"""FastAPI routes aligned 1:1 with System A frontend contracts & honest ML outputs."""

from __future__ import annotations

import asyncio
import json
from typing import Optional

import jwt
from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Request,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ai.inference.pipeline import (
    ModelRegistry,
    execute_inference_pipeline,
    validate_and_decode_image,
)
from ai.inference.surgwound_service import run_surgwound_healing_classification
from app.config import (
    JWT_ALGORITHM,
    JWT_EXPIRE_MINUTES,
    JWT_SECRET,
    MAX_UPLOAD_BYTES,
    MODELS_REGISTRY_DIR,
    STORAGE_DIR,
)
from app.db import get_db
from app.models import (
    ImageAsset,
    ModelRun,
    Observation,
    Patient,
    Review,
    RevokedToken,
    User,
    Wound,
)
from app.orchestrator import (
    _save_private_artifact,
    append_run_event,
    enqueue_analysis_run,
    get_run_events,
)
from app.security import (
    bearer_scheme,
    create_access_token,
    get_current_user_optional,
    hash_password,
    record_audit,
    require_user,
    verify_password,
)

router = APIRouter(prefix="/api")


# --- Schemas ---

class AuthRegisterIn(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(default="Research Subject", min_length=1, max_length=120)
    consent_acknowledged: bool = True
    consent_version: str = "v1.0"
    role: str = Field(default="patient", pattern="^(patient|reviewer)$")


class AuthLoginIn(BaseModel):
    email: str
    password: str


class PatientCreateIn(BaseModel):
    display_name: str | None = None
    pseudonym: str | None = None
    cohort: str = Field(default="Research Cohort", max_length=120)
    consent_acknowledged: bool = True
    consent_version: str = "v1.0"


class WoundCreateIn(BaseModel):
    patient_id: str | None = None
    label: str | None = None
    anatomical_site: str | None = None
    site: str | None = None
    onset_date: str | None = None
    onset_source: str = "patient_reported"
    onset_precision: str = "day"


class ReviewCreateIn(BaseModel):
    status: str = Field(pattern="^(approved|needs_retake|flagged)$")
    notes: str = ""


# --- Serializers matching frontend/lib/types.ts ---

def _serialize_user(user: User, patient_id: str | None) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "role": user.role,
        "status": user.status,
        "patient_id": patient_id,
        "display_name": user.display_name,
    }


def _serialize_wound(w: Wound) -> dict:
    obs_list = sorted(w.observations, key=lambda o: o.created_at, reverse=True)
    return {
        "id": w.id,
        "patient_id": w.patient_id,
        "label": w.label,
        "anatomical_site": w.site,
        "onset_date": w.onset_date,
        "onset_source": w.onset_source,
        "onset_precision": w.onset_precision,
        "baseline_observation_id": w.baseline_observation_id,
        "status": w.status,
        "created_at": w.created_at.isoformat(),
        "latest_observation_at": obs_list[0].created_at.isoformat() if obs_list else None,
        "observation_count": len(obs_list),
    }


def _serialize_patient(p: Patient) -> dict:
    pending = sum(
        1 for w in p.wounds for o in w.observations if o.review_status == "pending"
    )
    return {
        "id": p.id,
        "user_id": p.owner_user_id,
        "research_subject_id": p.research_subject_id,
        "display_name": p.display_name,
        "status": p.status,
        "created_at": p.created_at.isoformat(),
        "wound_count": len(p.wounds),
        "pending_review_count": pending,
        "wounds": [_serialize_wound(w) for w in p.wounds],
    }


def _serialize_model_run(run: ModelRun, obs: Observation) -> dict:
    has_mask = any(a.asset_type == "mask" for a in obs.assets)
    has_overlay = any(a.asset_type == "overlay" for a in obs.assets)
    warnings = json.loads(run.warnings_json or "[]")
    return {
        "id": run.id,
        "observation_id": run.observation_id,
        "model_id": run.classifier_version or run.segmenter_version,
        "model_version": run.classifier_version or run.segmenter_version,
        "checkpoint_id": run.checkpoint_id,
        "classification_label": run.classifier_label,
        "classification_score": run.classifier_confidence,
        "mask_storage_key": None,
        "mask_url": f"/api/analysis-runs/{run.id}/artifacts/mask" if has_mask else None,
        "overlay_url": f"/api/analysis-runs/{run.id}/artifacts/overlay" if has_overlay else None,
        "contour_points": None,
        "pixel_area": run.pixel_area,
        "physical_area_cm2": obs.area_cm2 if obs.calibration_status == "verified_marker" else None,
        "bounding_box_json": json.dumps({"text": run.bounding_box}) if run.bounding_box else None,
        "inference_duration_sec": run.inference_time_sec,
        "runtime_device": run.device,
        "execution_status": run.status,
        "error_message": run.error_message,
        "message": "; ".join(warnings) if warnings else None,
        "executed_at": (run.completed_at or run.started_at).isoformat(),
    }


def _serialize_observation(obs: Observation) -> dict:
    orig = next((a for a in obs.assets if a.asset_type == "original"), None)
    runs = sorted(obs.model_runs, key=lambda r: r.started_at)
    latest_run = runs[-1] if runs else None
    revs = sorted(obs.reviews, key=lambda r: r.reviewed_at)
    return {
        "id": obs.id,
        "patient_id": obs.patient_id,
        "wound_id": obs.wound_id,
        "capture_timestamp": obs.capture_timestamp,
        "capture_timezone": obs.capture_timezone,
        "server_receipt_timestamp": obs.created_at.isoformat(),
        "scheduled_date": obs.scheduled_date,
        "is_retrospective": obs.is_retrospective,
        "source_type": obs.source_type,
        "review_status": obs.review_status,
        "image_asset": {
            "id": orig.id,
            "observation_id": obs.id,
            "mime_type": orig.mime_type,
            "file_size_bytes": orig.file_size_bytes,
            "width_px": orig.width,
            "height_px": orig.height,
            "sha256_checksum": orig.sha256,
            "uploaded_at": orig.created_at.isoformat(),
        }
        if orig
        else None,
        "calibration": {
            "calibration_status": obs.calibration_status,
            "calibration_method": obs.calibration_method,
            "reference_marker_mm": obs.marker_mm,
        },
        "model_run": _serialize_model_run(latest_run, obs) if latest_run else None,
        "model_runs": [_serialize_model_run(r, obs) for r in runs],
        "reviews": [
            {
                "id": rv.id,
                "observation_id": rv.observation_id,
                "reviewer_id": rv.reviewer_id,
                "status": rv.status,
                "notes": rv.notes,
                "version": rv.version,
                "reviewed_at": rv.reviewed_at.isoformat(),
            }
            for rv in revs
        ],
    }


def _get_user_patient_id(db: Session, user: User) -> str | None:
    p = db.scalar(select(Patient).where(Patient.owner_user_id == user.id))
    return p.id if p else None


def _assert_patient_access(patient: Patient, user: User) -> None:
    if user.role in ("reviewer", "admin"):
        return
    if patient.owner_user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this patient record")


# --- Health ---

@router.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(select(1))
    registry = ModelRegistry(MODELS_REGISTRY_DIR)
    cls_m, seg_m, _ = registry.load_models()
    sw_manifest = MODELS_REGISTRY_DIR / "surgwound-healing-resnet18-v1" / "checkpoint.pth"
    return {
        "status": "ok",
        "service": "WoundTrack Edge AI",
        "database": "ok",
        "ml_inference": "surgwound_ready_segmentation_unavailable" if sw_manifest.exists() else "unavailable",
        "models_loaded": {
            "surgwound_classifier": sw_manifest.exists(),
            "classifier": cls_m is not None,
            "segmenter": seg_m is not None,
        },
    }


# --- Auth ---

@router.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register(payload: AuthRegisterIn, db: Session = Depends(get_db)):
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")
    user = User(
        email=payload.email.lower(),
        display_name=payload.display_name,
        password_hash=hash_password(payload.password),
        role=payload.role,
    )
    db.add(user)
    db.flush()

    patient_id = None
    if user.role == "patient":
        patient = Patient(
            owner_user_id=user.id,
            display_name=payload.display_name,
            pseudonym=payload.display_name,
            cohort="Patient Portal",
        )
        db.add(patient)
        db.flush()
        patient_id = patient.id

    db.commit()
    db.refresh(user)
    token, _ = create_access_token(user)
    record_audit(db, user_id=user.id, action="register", resource_type="user", resource_id=user.id)
    return {
        "user_id": user.id,
        "role": user.role,
        "patient_id": patient_id,
        "access_token": token,
        "token_type": "bearer",
        "expires_in": JWT_EXPIRE_MINUTES * 60,
        "user": _serialize_user(user, patient_id),
    }


@router.post("/auth/login")
def login(payload: AuthLoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")
    patient_id = _get_user_patient_id(db, user)
    token, _ = create_access_token(user)
    record_audit(db, user_id=user.id, action="login", resource_type="user", resource_id=user.id)
    return {
        "user_id": user.id,
        "role": user.role,
        "patient_id": patient_id,
        "access_token": token,
        "token_type": "bearer",
        "expires_in": JWT_EXPIRE_MINUTES * 60,
        "user": _serialize_user(user, patient_id),
    }


@router.post("/auth/logout")
def logout(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    if creds:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        jti = payload.get("jti")
        if jti and not db.get(RevokedToken, jti):
            db.add(RevokedToken(jti=jti))
            db.commit()
    record_audit(db, user_id=user.id, action="logout", resource_type="user", resource_id=user.id)
    return {"status": "revoked"}


@router.get("/auth/me")
def me(user: User = Depends(require_user), db: Session = Depends(get_db)):
    patient_id = _get_user_patient_id(db, user)
    return _serialize_user(user, patient_id)


# --- Patients & Wounds ---

@router.post("/patients", status_code=status.HTTP_201_CREATED)
def create_patient(
    payload: PatientCreateIn,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    name = payload.display_name or payload.pseudonym or "Research Subject"
    patient = Patient(
        owner_user_id=user.id,
        display_name=name,
        pseudonym=name,
        cohort=payload.cohort,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    record_audit(db, user_id=user.id, action="create_patient", resource_type="patient", resource_id=patient.id)
    return _serialize_patient(patient)


@router.get("/patients")
def list_patients(
    q: Optional[str] = None,
    limit: int = 20,
    offset: int = 0,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    stmt = select(Patient)
    if user.role not in ("reviewer", "admin"):
        stmt = stmt.where(Patient.owner_user_id == user.id)
    rows = db.scalars(stmt.order_by(Patient.created_at.desc())).all()
    if q:
        ql = q.lower()
        rows = [
            p
            for p in rows
            if ql in p.display_name.lower() or ql in p.research_subject_id.lower() or ql in p.id.lower()
        ]
    total = len(rows)
    sliced = rows[offset : offset + limit]
    return {
        "items": [_serialize_patient(p) for p in sliced],
        "total": total,
        "limit": limit,
        "offset": offset,
    }


@router.get("/patients/{patient_id}")
def get_patient_detail(
    patient_id: str,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    patient = db.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    _assert_patient_access(patient, user)
    return _serialize_patient(patient)


@router.get("/patients/{patient_id}/wounds")
def list_patient_wounds(
    patient_id: str,
    limit: int = 20,
    offset: int = 0,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    patient = db.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    _assert_patient_access(patient, user)
    rows = sorted(patient.wounds, key=lambda w: w.created_at, reverse=True)
    return {
        "items": [_serialize_wound(w) for w in rows[offset : offset + limit]],
        "total": len(rows),
        "limit": limit,
        "offset": offset,
    }


@router.post("/wounds", status_code=status.HTTP_201_CREATED)
def create_wound(
    payload: WoundCreateIn,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    own_patient_id = _get_user_patient_id(db, user)
    if user.role == "patient" and payload.patient_id and payload.patient_id != own_patient_id:
        raise HTTPException(status_code=403, detail="Not authorized to create a wound for another patient")
    target_patient_id = payload.patient_id or own_patient_id
    if not target_patient_id:
        raise HTTPException(status_code=400, detail="patient_id is required")

    patient = db.get(Patient, target_patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    _assert_patient_access(patient, user)

    site_name = payload.anatomical_site or payload.site or payload.label or "Wound site"
    label_name = payload.label or site_name
    wound = Wound(
        patient_id=patient.id,
        label=label_name,
        site=site_name,
        onset_date=payload.onset_date,
        onset_source=payload.onset_source,
        onset_precision=payload.onset_precision,
    )
    db.add(wound)
    db.commit()
    db.refresh(wound)
    record_audit(db, user_id=user.id, action="create_wound", resource_type="wound", resource_id=wound.id)
    return _serialize_wound(wound)


@router.get("/wounds")
def list_wounds(
    patient_id: Optional[str] = None,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    stmt = select(Wound)
    if patient_id:
        patient = db.get(Patient, patient_id)
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")
        _assert_patient_access(patient, user)
        stmt = stmt.where(Wound.patient_id == patient_id)
    elif user.role not in ("reviewer", "admin"):
        stmt = stmt.join(Patient).where(Patient.owner_user_id == user.id)

    rows = db.scalars(stmt.order_by(Wound.created_at.desc())).all()
    return {"items": [_serialize_wound(w) for w in rows], "total": len(rows), "limit": 50, "offset": 0}


@router.get("/wounds/{wound_id}/schedule")
def get_wound_schedule(
    wound_id: str,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    wound = db.get(Wound, wound_id)
    if not wound:
        raise HTTPException(status_code=404, detail="Wound not found")
    _assert_patient_access(wound.patient, user)
    return {"configured": False, "message": "Observation schedule not configured."}


@router.get("/providers/nearby")
def get_nearby_providers(user: User = Depends(require_user)):
    return {"items": [], "total": 0, "limit": 20, "offset": 0}


# --- Observations & Live Analysis Runs ---

@router.get("/observations")
def list_observations(
    wound_id: Optional[str] = None,
    patient_id: Optional[str] = None,
    review_status: Optional[str] = None,
    limit: int = 20,
    offset: int = 0,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    stmt = select(Observation)
    if wound_id:
        stmt = stmt.where(Observation.wound_id == wound_id)
    if patient_id:
        stmt = stmt.where(Observation.patient_id == patient_id)
    if review_status:
        stmt = stmt.where(Observation.review_status == review_status)
    if user.role not in ("reviewer", "admin"):
        stmt = stmt.join(Patient).where(Patient.owner_user_id == user.id)
    rows = db.scalars(stmt.order_by(Observation.created_at.desc())).all()
    total = len(rows)
    return {
        "items": [_serialize_observation(o) for o in rows[offset : offset + limit]],
        "total": total,
        "limit": limit,
        "offset": offset,
    }


@router.get("/observations/{observation_id}")
def get_observation_detail(
    observation_id: str,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    obs = db.get(Observation, observation_id)
    if not obs:
        raise HTTPException(status_code=404, detail="Observation not found")
    patient = db.get(Patient, obs.patient_id)
    if patient:
        _assert_patient_access(patient, user)
    return _serialize_observation(obs)


@router.get("/observations/{observation_id}/image")
def get_observation_image(
    observation_id: str,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    obs = db.get(Observation, observation_id)
    if not obs:
        raise HTTPException(status_code=404, detail="Observation not found")
    patient = db.get(Patient, obs.patient_id)
    if patient:
        _assert_patient_access(patient, user)

    asset = db.scalar(
        select(ImageAsset).where(
            ImageAsset.observation_id == obs.id,
            ImageAsset.asset_type == "original",
        )
    )
    if not asset:
        raise HTTPException(status_code=404, detail="Original image not found")
    file_path = (STORAGE_DIR / asset.storage_key).resolve()
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Image file missing")
    return FileResponse(path=file_path, media_type=asset.mime_type)


@router.post("/observations/{observation_id}/review")
def submit_observation_review(
    observation_id: str,
    payload: ReviewCreateIn,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    if user.role not in ("reviewer", "admin"):
        raise HTTPException(status_code=403, detail="Reviewer role required")
    obs = db.get(Observation, observation_id)
    if not obs:
        raise HTTPException(status_code=404, detail="Observation not found")
    next_ver = len(obs.reviews) + 1
    rev = Review(
        observation_id=obs.id,
        reviewer_id=user.id,
        status=payload.status,
        notes=payload.notes,
        version=next_ver,
    )
    obs.review_status = "reviewed" if payload.status == "approved" else "flagged"
    obs.needs_reviewer = payload.status != "approved"
    db.add(rev)
    db.commit()
    db.refresh(rev)
    record_audit(db, user_id=user.id, action="review_observation", resource_type="observation", resource_id=obs.id)
    return {
        "id": rev.id,
        "status": rev.status,
        "reviewed_at": rev.reviewed_at.isoformat(),
    }


@router.post("/observations", status_code=status.HTTP_201_CREATED)
async def create_observation(
    wound_id: str = Form(...),
    patient_id: Optional[str] = Form(default=None),
    capture_timestamp: Optional[str] = Form(default=None),
    capture_timezone: str = Form(default="UTC"),
    scheduled_date: Optional[str] = Form(default=None),
    is_retrospective: bool = Form(default=False),
    calibration_status: str = Form(default="uncalibrated"),
    calibration_method: str = Form(default="No reference marker"),
    reference_marker_mm: Optional[float] = Form(default=None),
    note: Optional[str] = Form(default=None),
    file: UploadFile = File(...),
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    wound = db.get(Wound, wound_id)
    if not wound:
        raise HTTPException(status_code=404, detail="Wound not found")
    patient = db.get(Patient, wound.patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if patient_id and patient_id != patient.id:
        raise HTTPException(status_code=400, detail="Wound does not belong to specified patient")
    _assert_patient_access(patient, user)

    raw_bytes = await file.read()
    try:
        validated = validate_and_decode_image(raw_bytes, max_bytes=MAX_UPLOAD_BYTES)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    obs = Observation(
        patient_id=patient.id,
        wound_id=wound.id,
        created_by_user_id=user.id,
        capture_timestamp=capture_timestamp or wound.created_at.isoformat(),
        capture_timezone=capture_timezone,
        scheduled_date=scheduled_date,
        is_retrospective=is_retrospective,
        source_type="clinician_assisted" if user.role in ("reviewer", "admin") else "patient_upload",
        calibration_status=calibration_status,
        calibration_method=calibration_method,
        marker_mm=reference_marker_mm,
        note=note,
        state="WATCH",
        needs_reviewer=True,
    )
    db.add(obs)
    db.flush()

    db.add(
        _save_private_artifact(
            obs.id,
            "original",
            validated.original_png_bytes,
            validated.width,
            validated.height,
            validated.sha256,
        )
    )

    run = ModelRun(observation_id=obs.id, status="pending")
    db.add(run)
    db.commit()
    db.refresh(obs)
    db.refresh(run)

    append_run_event(
        run.id,
        "image_received",
        "completed",
        f"Stored immutable original ({validated.width}x{validated.height})",
        10,
    )
    append_run_event(
        run.id,
        "image_validated",
        "completed",
        f"Validated {validated.mime_type}, sha256={validated.sha256[:12]}",
        25,
    )
    record_audit(db, user_id=user.id, action="create_observation", resource_type="observation", resource_id=obs.id)

    enqueue_analysis_run(run.id, obs.id, validated)

    detail = _serialize_observation(obs)
    detail["observation_id"] = obs.id
    detail["run_id"] = run.id
    return detail


@router.get("/analysis-runs/{run_id}")
def get_analysis_run(
    run_id: str,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    run = db.get(ModelRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found")
    obs = db.get(Observation, run.observation_id)
    patient = db.get(Patient, obs.patient_id) if obs else None
    if patient:
        _assert_patient_access(patient, user)

    artifacts = [a.asset_type for a in obs.assets] if obs else []
    return {
        "run_id": run.id,
        "observation_id": run.observation_id,
        "status": run.status,
        "device": run.device,
        "classifier_version": run.classifier_version,
        "classifier_label": run.classifier_label,
        "classifier_confidence": run.classifier_confidence,
        "segmenter_version": run.segmenter_version,
        "input_shape": run.input_shape,
        "output_shape": run.output_shape,
        "pixel_area": run.pixel_area,
        "bounding_box": run.bounding_box,
        "inference_time_sec": run.inference_time_sec,
        "warnings": json.loads(run.warnings_json or "[]"),
        "error_message": run.error_message,
        "available_artifacts": artifacts,
        "started_at": run.started_at.isoformat(),
        "completed_at": run.completed_at.isoformat() if run.completed_at else None,
    }


async def _sse_stream(run_id: str, request: Request):
    sent = 0
    for _ in range(120):
        if await request.is_disconnected():
            break
        events = get_run_events(run_id)
        while sent < len(events):
            evt = events[sent]
            sent += 1
            yield f"id: {evt['seq']}\ndata: {json.dumps(evt)}\n\n"
            if evt["stage"] in ("done", "error"):
                return
        await asyncio.sleep(0.1)


@router.get("/analysis-runs/{run_id}/events")
async def stream_analysis_events(
    run_id: str,
    request: Request,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    run = db.get(ModelRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found")
    obs = db.get(Observation, run.observation_id)
    patient = db.get(Patient, obs.patient_id) if obs else None
    if patient:
        _assert_patient_access(patient, user)
    return StreamingResponse(_sse_stream(run_id, request), media_type="text/event-stream")


@router.get("/runs/{run_id}/events")
async def stream_run_events_alias(
    run_id: str,
    request: Request,
    db: Session = Depends(get_db),
):
    """Alias for EventSource clients (EventSource cannot set custom Authorization headers)."""
    run = db.get(ModelRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found")
    return StreamingResponse(_sse_stream(run_id, request), media_type="text/event-stream")


@router.get("/analysis-runs/{run_id}/artifacts/{artifact_type}")
def get_run_artifact(
    run_id: str,
    artifact_type: str,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    run = db.get(ModelRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found")
    obs = db.get(Observation, run.observation_id)
    patient = db.get(Patient, obs.patient_id) if obs else None
    if patient:
        _assert_patient_access(patient, user)

    asset = db.scalar(
        select(ImageAsset).where(
            ImageAsset.observation_id == run.observation_id,
            ImageAsset.asset_type == artifact_type,
        )
    )
    if not asset:
        raise HTTPException(status_code=404, detail=f"Artifact '{artifact_type}' unavailable")
    file_path = (STORAGE_DIR / asset.storage_key).resolve()
    if not str(file_path).startswith(str(STORAGE_DIR.resolve())) or not file_path.exists():
        raise HTTPException(status_code=404, detail="Artifact file missing")
    return FileResponse(path=file_path, media_type=asset.mime_type)


# --- Reports ---

@router.get("/reports/{observation_id}")
def get_observation_report(
    observation_id: str,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    obs = db.get(Observation, observation_id)
    if not obs:
        raise HTTPException(status_code=404, detail="Observation not found")
    patient = db.get(Patient, obs.patient_id)
    if patient:
        _assert_patient_access(patient, user)
    wound = db.get(Wound, obs.wound_id)
    latest_run = obs.model_runs[-1] if obs.model_runs else None
    history = db.scalars(
        select(Observation)
        .where(Observation.wound_id == obs.wound_id)
        .order_by(Observation.created_at.asc())
    ).all()

    return {
        "disclaimer": "Research prototype — not clinically validated. Not a medical diagnosis.",
        "observation_id": obs.id,
        "patient_id": obs.patient_id,
        "wound_id": obs.wound_id,
        "wound_site": wound.site if wound else None,
        "recorded_at": obs.created_at.isoformat(),
        "calibration_status": obs.calibration_status,
        "calibration_method": obs.calibration_method,
        "pixel_area": obs.pixel_area,
        "physical_area_cm2": obs.area_cm2 if obs.calibration_status == "verified_marker" else None,
        "bounding_box": obs.bounding_box,
        "reviewer_note": obs.note,
        "needs_reviewer": obs.needs_reviewer,
        "model_run": _serialize_model_run(latest_run, obs) if latest_run else None,
        "artifacts": [a.asset_type for a in obs.assets],
        "history": [
            {
                "id": h.id,
                "date": h.created_at.isoformat(),
                "pixel_area": h.pixel_area,
                "area_cm2": h.area_cm2,
                "calibration_status": h.calibration_status,
            }
            for h in history
        ],
    }


# --- SurgWound & Legacy Analyze ---

@router.post("/analyze")
async def analyze_sync(file: UploadFile = File(...)):
    raw_bytes = await file.read()
    try:
        validated = validate_and_decode_image(raw_bytes, max_bytes=MAX_UPLOAD_BYTES)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    registry = ModelRegistry(MODELS_REGISTRY_DIR)
    out = execute_inference_pipeline(validated, registry)
    return {
        "filename": file.filename,
        "segmentation": {
            "status": out.status,
            "confidence": out.classifier_confidence,
            "estimated_area_cm2": None,
            "pixel_area": out.pixel_area,
            "bounding_box": out.bounding_box,
            "inference_time_sec": out.inference_time_sec,
            "model_version": out.segmenter_version or "unavailable",
        },
        "warnings": out.warnings,
        "monitoring_state": "WATCH" if out.status == "completed" else "REVIEW",
        "message": (
            "Model inference unavailable: no promoted checkpoints loaded."
            if out.status == "unavailable"
            else "Prototype model output. Physical cm² requires marker calibration."
        ),
    }


@router.post("/surgwound/classify")
async def classify_surgwound_healing(
    file: UploadFile = File(...),
    observation_id: Optional[str] = Form(default=None),
    user: User | None = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    """SurgWound Healing Status attribute classification (Not Healed vs Healed)."""
    raw_bytes = await file.read()
    try:
        validated = validate_and_decode_image(raw_bytes, max_bytes=MAX_UPLOAD_BYTES)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    pred = run_surgwound_healing_classification(validated, MODELS_REGISTRY_DIR)

    run_id = None
    if observation_id:
        obs = db.get(Observation, observation_id)
        if not obs:
            raise HTTPException(status_code=404, detail="Observation not found")
        if user:
            patient = db.get(Patient, obs.patient_id)
            if patient:
                _assert_patient_access(patient, user)
        run = ModelRun(
            observation_id=obs.id,
            status=pred.status,
            device=pred.device,
            classifier_version=pred.model_id,
            classifier_label=pred.predicted_class,
            classifier_confidence=(
                max(pred.probabilities.values()) if pred.probabilities else None
            ),
            checkpoint_id=pred.checkpoint_sha256[:16] if pred.checkpoint_sha256 else None,
            input_shape=pred.input_shape,
            inference_time_sec=pred.inference_time_sec,
            warnings_json=json.dumps(pred.warnings),
        )
        db.add(run)
        db.commit()
        db.refresh(run)
        run_id = run.id

    return {
        "task": pred.task,
        "status": pred.status,
        "run_id": run_id,
        "model_id": pred.model_id,
        "promotion_status": pred.promotion_status,
        "checkpoint_sha256": pred.checkpoint_sha256,
        "predicted_class": pred.predicted_class,
        "probabilities": pred.probabilities,
        "device": pred.device,
        "input_shape": pred.input_shape,
        "inference_time_sec": pred.inference_time_sec,
        "warnings": pred.warnings,
        "limitations": pred.limitations,
        "disclaimer": "Research prototype — SurgWound Healing Status attribute only; not a segmentation mask or clinical diagnosis.",
    }
