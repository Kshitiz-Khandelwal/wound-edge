"""Background analysis run orchestrator and SSE event store."""

from __future__ import annotations

import json
import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

from ai.inference.pipeline import (
    ModelRegistry,
    ValidatedImage,
    execute_inference_pipeline,
)
from ai.inference.surgwound_service import run_surgwound_healing_classification
from app.config import MODELS_REGISTRY_DIR, STORAGE_DIR
from app.db import SessionLocal
from app.models import ImageAsset, ModelRun, Observation

_EXECUTOR = ThreadPoolExecutor(max_workers=2, thread_name_prefix="wt-infer")
_EVENTS_LOCK = threading.Lock()
_RUN_EVENTS: dict[str, list[dict]] = {}


def append_run_event(
    run_id: str,
    stage: str,
    status: str,
    detail: str,
    progress_pct: int | None = None,
) -> dict:
    with _EVENTS_LOCK:
        seq = len(_RUN_EVENTS.setdefault(run_id, [])) + 1
        evt = {
            "event_id": f"{run_id}-{seq}",
            "run_id": run_id,
            "seq": seq,
            "stage": stage,
            "status": status,
            "message": detail,
            "detail": detail,
            "progress_pct": progress_pct,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
        _RUN_EVENTS[run_id].append(evt)
        return evt


def get_run_events(run_id: str) -> list[dict]:
    with _EVENTS_LOCK:
        return list(_RUN_EVENTS.get(run_id, []))


def _save_private_artifact(
    obs_id: str,
    asset_type: str,
    data: bytes,
    width: int,
    height: int,
    sha256: str,
) -> ImageAsset:
    obs_dir = STORAGE_DIR / obs_id
    obs_dir.mkdir(parents=True, exist_ok=True)
    key = f"{obs_id}/{asset_type}_{uuid.uuid4().hex[:8]}.png"
    target = STORAGE_DIR / key
    target.write_bytes(data)
    return ImageAsset(
        observation_id=obs_id,
        asset_type=asset_type,
        storage_key=key,
        mime_type="image/png",
        file_size_bytes=len(data),
        width=width,
        height=height,
        sha256=sha256,
    )


def _run_job(run_id: str, obs_id: str, validated: ValidatedImage) -> None:
    db = SessionLocal()
    try:
        run = db.get(ModelRun, run_id)
        obs = db.get(Observation, obs_id)
        if not run or not obs:
            return
        run.status = "running"
        db.commit()

        # 1. Run genuine SurgWound Healing Status classification if checkpoint is present
        append_run_event(run_id, "surgwound_classification", "started", "Checking SurgWound ResNet-18 checkpoint", 35)
        sw_pred = run_surgwound_healing_classification(validated, MODELS_REGISTRY_DIR)
        if sw_pred.status == "completed" and sw_pred.predicted_class and sw_pred.probabilities:
            conf = sw_pred.probabilities.get(sw_pred.predicted_class, max(sw_pred.probabilities.values()))
            append_run_event(
                run_id,
                "surgwound_classification",
                "completed",
                f"SurgWound Healing Status: {sw_pred.predicted_class} ({conf:.1%})",
                60,
            )
        else:
            append_run_event(
                run_id,
                "surgwound_classification",
                sw_pred.status,
                "SurgWound classification unavailable",
                60,
            )

        # 2. Check segmentation pipeline (honestly unavailable if no segmentation checkpoint exists)
        registry = ModelRegistry(MODELS_REGISTRY_DIR)
        out = execute_inference_pipeline(
            validated,
            registry,
            on_stage=lambda s, st, d: append_run_event(run_id, s, st, d, 85),
        )

        for asset_type, png_bytes in out.artifacts.items():
            if asset_type == "original":
                continue
            db.add(
                _save_private_artifact(
                    obs_id,
                    asset_type,
                    png_bytes,
                    validated.width,
                    validated.height,
                    validated.sha256,
                )
            )

        # A healing-status classifier cannot identify a wound boundary. A run is only
        # complete for the patient-facing wound workflow when segmentation produced
        # a genuine region and measurements.
        warnings = list(sw_pred.warnings) + list(out.warnings)
        run.status = out.status
        if out.status != "completed":
            warnings.insert(
                0,
                "Wound region not identified. No wound boundary, area, or measurement was created from this photograph.",
            )

        run.device = sw_pred.device if sw_pred.status == "completed" else out.device
        run.classifier_version = sw_pred.model_id if sw_pred.status == "completed" else out.classifier_version
        run.classifier_label = sw_pred.predicted_class if sw_pred.status == "completed" else out.classifier_label
        run.classifier_confidence = (
            sw_pred.probabilities.get(sw_pred.predicted_class)
            if (sw_pred.status == "completed" and sw_pred.probabilities and sw_pred.predicted_class)
            else out.classifier_confidence
        )
        run.checkpoint_id = sw_pred.checkpoint_sha256[:16] if sw_pred.checkpoint_sha256 else None
        run.segmenter_version = out.segmenter_version
        run.input_shape = sw_pred.input_shape or out.input_shape
        run.output_shape = out.output_shape
        run.pixel_area = out.pixel_area  # None when segmentation is unavailable
        run.bounding_box = out.bounding_box  # None when segmentation is unavailable
        run.inference_time_sec = sw_pred.inference_time_sec if sw_pred.status == "completed" else out.inference_time_sec
        run.warnings_json = json.dumps(warnings)
        run.error_message = (
            out.error_message
            if out.status == "failed"
            else (
                "Wound region not identified; the original photograph has been saved."
                if out.status != "completed"
                else None
            )
        )
        run.completed_at = datetime.now(timezone.utc)

        if out.pixel_area is not None:
            obs.pixel_area = out.pixel_area
        if out.bounding_box is not None:
            obs.bounding_box = out.bounding_box

        db.commit()
        append_run_event(
            run_id,
            "done",
            run.status,
            f"Run finished (classification={run.classifier_label or 'unavailable'}, segmentation={out.status})",
            100,
        )
    except Exception as exc:
        db.rollback()
        run = db.get(ModelRun, run_id)
        if run:
            run.status = "failed"
            run.error_message = "Inference execution failed."
            run.completed_at = datetime.now(timezone.utc)
            db.commit()
        append_run_event(run_id, "error", "failed", str(exc), 100)
    finally:
        db.close()


def enqueue_analysis_run(run_id: str, obs_id: str, validated: ValidatedImage) -> None:
    _EXECUTOR.submit(_run_job, run_id, obs_id, validated)
