"""Background analysis run orchestrator and SSE event store."""

from __future__ import annotations

import json
import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

from ai.inference.pipeline import (
    ModelRegistry,
    ValidatedImage,
    execute_inference_pipeline,
)
from app.config import MODELS_REGISTRY_DIR, STORAGE_DIR
from app.db import SessionLocal
from app.models import ImageAsset, ModelRun, Observation

_EXECUTOR = ThreadPoolExecutor(max_workers=2, thread_name_prefix="wt-infer")
_EVENTS_LOCK = threading.Lock()
_RUN_EVENTS: dict[str, list[dict]] = {}


def append_run_event(run_id: str, stage: str, status: str, detail: str) -> dict:
    with _EVENTS_LOCK:
        seq = len(_RUN_EVENTS.setdefault(run_id, [])) + 1
        evt = {
            "run_id": run_id,
            "seq": seq,
            "stage": stage,
            "status": status,
            "detail": detail,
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

        registry = ModelRegistry(MODELS_REGISTRY_DIR)
        out = execute_inference_pipeline(
            validated,
            registry,
            on_stage=lambda s, st, d: append_run_event(run_id, s, st, d),
        )

        for asset_type, png_bytes in out.artifacts.items():
            if asset_type == "original":
                continue  # original already saved before background job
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

        run.status = out.status
        run.device = out.device
        run.classifier_version = out.classifier_version
        run.classifier_label = out.classifier_label
        run.classifier_confidence = out.classifier_confidence
        run.segmenter_version = out.segmenter_version
        run.input_shape = out.input_shape
        run.output_shape = out.output_shape
        run.pixel_area = out.pixel_area
        run.bounding_box = out.bounding_box
        run.inference_time_sec = out.inference_time_sec
        run.warnings_json = json.dumps(out.warnings)
        run.error_message = out.error_message
        run.completed_at = datetime.now(timezone.utc)

        if out.pixel_area is not None:
            obs.pixel_area = out.pixel_area
        if out.bounding_box is not None:
            obs.bounding_box = out.bounding_box

        db.commit()
        append_run_event(run_id, "done", out.status, f"Run finished with status={out.status}")
    except Exception as exc:
        db.rollback()
        run = db.get(ModelRun, run_id)
        if run:
            run.status = "failed"
            run.error_message = "Inference execution failed."
            run.completed_at = datetime.now(timezone.utc)
            db.commit()
        append_run_event(run_id, "error", "failed", str(exc))
    finally:
        db.close()


def enqueue_analysis_run(run_id: str, obs_id: str, validated: ValidatedImage) -> None:
    _EXECUTOR.submit(_run_job, run_id, obs_id, validated)
