"""FastAPI routes for auth, patients, wounds, observations, SSE analysis runs, artifacts, and reports."""

from __future__ import annotations

import asyncio
import json
from pathlib import Path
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
    role: str = Field(default="patient", pattern="^(patient|reviewer)$")


class AuthLoginIn(BaseModel):
    email: str
    password: str


class PatientCreateIn(BaseModel):
    pseudonym: str = Field(min_length=2, max_length=120)
    cohort: str = Field(default="Research Cohort", max_length=120)


class WoundCreateIn(BaseModel):
    patient_id: str
    site: str = Field(min_length=2, max_length=160)


class ObservationJsonIn(BaseModel):
    patient_id: str
    wound_id: str
    area_cm2: float | None = None
    calibration_status: str = "uncalibrated"
    note: str | None = None


# --- Health ---

@router.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(select(1))
    registry = ModelRegistry(MODELS_REGISTRY_DIR)
    cls_m, seg_m, _ = registry.load_models()
    return {
        "status": "ok",
        "service": "WoundTrack Edge AI",
        "database": "connected",
        "models_loaded": {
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
        password_hash=hash_password(payload.password),
        role=payload.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token, _ = create_access_token(user)
    record_audit(db, user_id=user.id, action="register", resource_type="user", resource_id=user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "role": user.role},
    }


@router.post("/auth/login")
def login(payload: AuthLoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")
    token, _ = create_access_token(user)
    record_audit(db, user_id=user.id, action="login", resource_type="user", resource_id=user.id)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "email": user.email, "role": user.role},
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
def me(user: User = Depends(require_user)):
    return {"id": user.id, "email": user.email, "role": user.role}


# --- Patients & Wounds ---

def _assert_patient_access(patient: Patient, user: User) -> None:
    if user.role == "reviewer":
        return
    if patient.owner_user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this patient record")


@router.post("/patients", status_code=status.HTTP_201_CREATED)
def create_patient(
    payload: PatientCreateIn,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    patient = Patient(
        owner_user_id=user.id,
        pseudonym=payload.pseudonym,
        cohort=payload.cohort,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    record_audit(db, user_id=user.id, action="create_patient", resource_type="patient", resource_id=patient.id)
    return {
        "id": patient.id,
        "pseudonym": patient.pseudonym,
        "cohort": patient.cohort,
        "created_at": patient.created_at.isoformat(),
    }


@router.get("/patients")
def list_patients(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    stmt = select(Patient)
    if user.role != "reviewer":
        stmt = stmt.where(Patient.owner_user_id == user.id)
    rows = db.scalars(stmt.order_by(Patient.created_at.desc())).all()
    return {
        "items": [
            {
                "id": p.id,
                "pseudonym": p.pseudonym,
                "cohort": p.cohort,
                "wound_count": len(p.wounds),
                "created_at": p.created_at.isoformat(),
            }
            for p in rows
        ]
    }


@router.post("/wounds", status_code=status.HTTP_201_CREATED)
def create_wound(
    payload: WoundCreateIn,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    patient = db.get(Patient, payload.patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    _assert_patient_access(patient, user)

    wound = Wound(patient_id=patient.id, site=payload.site)
    db.add(wound)
    db.commit()
    db.refresh(wound)
    record_audit(db, user_id=user.id, action="create_wound", resource_type="wound", resource_id=wound.id)
    return {
        "id": wound.id,
        "patient_id": wound.patient_id,
        "site": wound.site,
        "created_at": wound.created_at.isoformat(),
    }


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
    elif user.role != "reviewer":
        stmt = stmt.join(Patient).where(Patient.owner_user_id == user.id)

    rows = db.scalars(stmt.order_by(Wound.created_at.desc())).all()
    return {
        "items": [
            {
                "id": w.id,
                "patient_id": w.patient_id,
                "site": w.site,
                "created_at": w.created_at.isoformat(),
            }
            for w in rows
        ]
    }


# --- Observations & Live Analysis Runs ---

@router.get("/observations")
def list_observations(
    wound_id: Optional[str] = None,
    user: User | None = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    stmt = select(Observation)
    if wound_id:
        stmt = stmt.where(Observation.wound_id == wound_id)
    if user and user.role != "reviewer":
        stmt = stmt.join(Patient).where(Patient.owner_user_id == user.id)
    rows = db.scalars(stmt.order_by(Observation.created_at.desc())).all()
    return {
        "items": [
            {
                "id": o.id,
                "patient_id": o.patient_id,
                "wound_id": o.wound_id,
                "date": o.created_at.date().isoformat(),
                "area": o.area_cm2,
                "pixel_area": o.pixel_area,
                "bounding_box": o.bounding_box,
                "par": o.par_percent,
                "calibration_status": o.calibration_status,
                "state": o.state,
                "needs_reviewer": o.needs_reviewer,
                "note": o.note,
            }
            for o in rows
        ]
    }


@router.post("/observations", status_code=status.HTTP_201_CREATED)
async def create_observation(
    request: Request,
    patient_id: Optional[str] = Form(default=None),
    wound_id: Optional[str] = Form(default=None),
    calibration_status: str = Form(default="uncalibrated"),
    calibration_method: str = Form(default="No reference marker"),
    marker_mm: Optional[float] = Form(default=None),
    note: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
    user: User | None = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    # Support backward-compatible JSON body when no multipart file is sent
    content_type = request.headers.get("content-type", "")
    if "application/json" in content_type:
        body = ObservationJsonIn.model_validate(await request.json())
        patient = db.get(Patient, body.patient_id)
        wound = db.get(Wound, body.wound_id)
        if not patient or not wound or wound.patient_id != patient.id:
            raise HTTPException(status_code=404, detail="Valid patient and wound pair required")
        if user:
            _assert_patient_access(patient, user)
        obs = Observation(
            patient_id=patient.id,
            wound_id=wound.id,
            created_by_user_id=user.id if user else None,
            calibration_status=body.calibration_status,
            area_cm2=body.area_cm2 if body.calibration_status == "verified_marker" else None,
            note=body.note,
            state="WATCH",
        )
        db.add(obs)
        db.commit()
        db.refresh(obs)
        return {
            "id": obs.id,
            "area": obs.area_cm2,
            "par": obs.par_percent,
            "state": obs.state,
            "created_at": obs.created_at.isoformat(),
        }

    # Canonical multipart image submission + async inference run
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required for image submission")
    if not patient_id or not wound_id or not file:
        raise HTTPException(status_code=422, detail="patient_id, wound_id, and image file are required")

    patient = db.get(Patient, patient_id)
    wound = db.get(Wound, wound_id)
    if not patient or not wound:
        raise HTTPException(status_code=404, detail="Patient or wound not found")
    _assert_patient_access(patient, user)
    if wound.patient_id != patient.id:
        raise HTTPException(status_code=400, detail="Wound does not belong to specified patient")

    raw_bytes = await file.read()
    try:
        validated = validate_and_decode_image(raw_bytes, max_bytes=MAX_UPLOAD_BYTES)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    obs = Observation(
        patient_id=patient.id,
        wound_id=wound.id,
        created_by_user_id=user.id,
        calibration_status=calibration_status,
        calibration_method=calibration_method,
        marker_mm=marker_mm,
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

    append_run_event(run.id, "image_received", "completed", f"Stored immutable original ({validated.width}x{validated.height})")
    append_run_event(run.id, "image_validated", "completed", f"Validated {validated.mime_type}, sha256={validated.sha256[:12]}")
    record_audit(db, user_id=user.id, action="create_observation", resource_type="observation", resource_id=obs.id)

    enqueue_analysis_run(run.id, obs.id, validated)

    return {
        "observation_id": obs.id,
        "run_id": run.id,
        "status": run.status,
        "created_at": obs.created_at.isoformat(),
    }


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

    async def event_generator():
        sent = 0
        for _ in range(120):
            if await request.is_disconnected():
                break
            events = get_run_events(run_id)
            while sent < len(events):
                evt = events[sent]
                sent += 1
                yield f"id: {evt['seq']}\nevent: {evt['stage']}\ndata: {json.dumps(evt)}\n\n"
                if evt["stage"] in ("done", "error"):
                    return
            await asyncio.sleep(0.1)

    return StreamingResponse(event_generator(), media_type="text/event-stream")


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
        "model_run": {
            "run_id": latest_run.id,
            "status": latest_run.status,
            "device": latest_run.device,
            "classifier_version": latest_run.classifier_version,
            "classifier_label": latest_run.classifier_label,
            "classifier_confidence": latest_run.classifier_confidence,
            "segmenter_version": latest_run.segmenter_version,
            "inference_time_sec": latest_run.inference_time_sec,
            "warnings": json.loads(latest_run.warnings_json or "[]"),
        }
        if latest_run
        else None,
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


# --- Backward-compatible synchronous /api/analyze ---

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
