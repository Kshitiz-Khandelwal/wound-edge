"""Unit and integration tests for WoundTrack Edge backend and PyTorch inference pipeline."""

from __future__ import annotations

import io
import os
import sys
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Use an isolated test SQLite DB and storage directory
os.environ["DATABASE_URL"] = f"sqlite:///{(REPO_ROOT / 'database' / 'test_woundtrack.db').as_posix()}"

from ai.inference.pipeline import (  # noqa: E402
    ModelRegistry,
    execute_inference_pipeline,
    validate_and_decode_image,
)
from ai.models.classifier import build_wound_classifier  # noqa: E402
from ai.models.unet import WoundUNet  # noqa: E402
from app.db import Base, engine  # noqa: E402
from main import app  # noqa: E402


def _make_png_bytes(width: int = 320, height: int = 200) -> bytes:
    img = Image.new("RGB", (width, height), color=(190, 120, 100))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture(autouse=True)
def reset_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


def test_validate_and_decode_rejects_corrupt_and_empty():
    with pytest.raises(ValueError, match="empty"):
        validate_and_decode_image(b"")
    with pytest.raises(ValueError, match="Invalid"):
        validate_and_decode_image(b"not-an-image")


def test_inference_honestly_unavailable_without_checkpoints(tmp_path: Path):
    validated = validate_and_decode_image(_make_png_bytes(160, 120))
    registry = ModelRegistry(tmp_path)
    out = execute_inference_pipeline(validated, registry)

    assert out.status == "unavailable"
    assert out.classifier_confidence is None
    assert out.pixel_area is None
    assert "original" in out.artifacts
    assert "mask" not in out.artifacts
    assert any("No promoted model checkpoints" in w for w in out.warnings)


def test_inference_pipeline_with_real_pytorch_models(tmp_path: Path):
    validated = validate_and_decode_image(_make_png_bytes(320, 200))
    registry = ModelRegistry(tmp_path)
    cls_model = build_wound_classifier(num_classes=2).eval()
    seg_model = WoundUNet(base_channels=8).eval()

    stages: list[str] = []
    out = execute_inference_pipeline(
        validated,
        registry,
        cls_model_override=cls_model,
        seg_model_override=seg_model,
        on_stage=lambda s, _st, _d: stages.append(s),
    )

    assert out.status == "completed"
    assert out.classifier_label in ("Healthy", "Wound")
    assert 0.0 <= (out.classifier_confidence or 0.0) <= 1.0
    assert out.pixel_area is not None
    assert out.bounding_box is not None
    assert {"original", "preprocessed", "probability_map", "mask", "overlay"} <= set(out.artifacts.keys())
    mask_img = Image.open(io.BytesIO(out.artifacts["mask"]))
    assert mask_img.size == (320, 200)
    assert "result_assembled" in stages


def test_end_to_end_auth_patient_wound_observation_sse_and_report():
    with TestClient(app) as client:
        # 1. Health
        h = client.get("/api/health")
        assert h.status_code == 200
        assert h.json()["status"] == "ok"

        # 2. Register patient1 (auto-creates Patient record) & patient2 & reviewer
        r1 = client.post(
            "/api/auth/register",
            json={
                "email": "patient1@example.org",
                "password": "strongpassword1",
                "display_name": "Patient One",
                "consent_acknowledged": True,
                "consent_version": "v1.0",
                "role": "patient",
            },
        )
        assert r1.status_code == 201
        token1 = r1.json()["access_token"]
        patient_id = r1.json()["patient_id"]
        assert patient_id is not None
        headers1 = {"Authorization": f"Bearer {token1}"}

        r2 = client.post(
            "/api/auth/register",
            json={
                "email": "patient2@example.org",
                "password": "strongpassword2",
                "display_name": "Patient Two",
                "role": "patient",
            },
        )
        assert r2.status_code == 201
        headers2 = {"Authorization": f"Bearer {r2.json()['access_token']}"}

        rev_reg = client.post(
            "/api/auth/register",
            json={
                "email": "reviewer@example.org",
                "password": "reviewerpassword1",
                "display_name": "Dr Reviewer",
                "role": "reviewer",
            },
        )
        assert rev_reg.status_code == 201
        rev_headers = {"Authorization": f"Bearer {rev_reg.json()['access_token']}"}

        # 3. Ownership check: patient2 cannot create a wound on patient1
        w_forbidden = client.post(
            "/api/wounds",
            json={"patient_id": patient_id, "label": "Ankle", "anatomical_site": "Left ankle"},
            headers=headers2,
        )
        assert w_forbidden.status_code == 403

        w = client.post(
            "/api/wounds",
            json={"label": "Ankle", "anatomical_site": "Left ankle"},
            headers=headers1,
        )
        assert w.status_code == 201
        wound_id = w.json()["id"]

        # 4. Upload RGB image (canonical contract: wound_id + file) -> Observation + ModelRun
        obs_res = client.post(
            "/api/observations",
            data={
                "wound_id": wound_id,
                "capture_timestamp": "2026-12-11T10:00:00Z",
                "capture_timezone": "UTC",
                "calibration_status": "uncalibrated",
            },
            files={"file": ("wound.png", _make_png_bytes(240, 180), "image/png")},
            headers=headers1,
        )
        assert obs_res.status_code == 201
        obs_id = obs_res.json()["observation_id"]
        run_id = obs_res.json()["run_id"]

        # 5. A healing-status classifier does not substitute for wound identification.
        run_data = None
        for _ in range(40):
            rr = client.get(f"/api/analysis-runs/{run_id}", headers=headers1)
            assert rr.status_code == 200
            run_data = rr.json()
            if run_data["status"] in ("unavailable", "completed", "failed"):
                break
            time.sleep(0.05)

        assert run_data is not None
        seg_manifest = REPO_ROOT / "models" / "registry" / "manifest.json"
        if seg_manifest.exists():
            assert run_data["status"] == "completed"
            assert isinstance(run_data["pixel_area"], int)
            assert "mask" in run_data["available_artifacts"]
            assert "overlay" in run_data["available_artifacts"]
        else:
            assert run_data["status"] == "unavailable"
            assert run_data["pixel_area"] is None
        assert run_data["classifier_label"] in ("Healed", "Not Healed")
        assert "original" in run_data["available_artifacts"]

        # 6. SSE events stream via /api/runs/{run_id}/events
        sse = client.get(f"/api/runs/{run_id}/events")
        assert sse.status_code == 200
        assert "text/event-stream" in sse.headers["content-type"]
        assert "image_received" in sse.text

        # 7. Private image retrieval via /api/observations/{id}/image (authorized vs unauthorized)
        img_ok = client.get(f"/api/observations/{obs_id}/image", headers=headers1)
        assert img_ok.status_code == 200
        assert img_ok.headers["content-type"] == "image/png"

        img_denied = client.get(f"/api/observations/{obs_id}/image", headers=headers2)
        assert img_denied.status_code == 403

        # 8. Reviewer sign-off
        rev_res = client.post(
            f"/api/observations/{obs_id}/review",
            json={"status": "approved", "notes": "Verified original image and SurgWound output."},
            headers=rev_headers,
        )
        assert rev_res.status_code == 200
        assert rev_res.json()["status"] == "approved"

        # 9. Report generation
        rep = client.get(f"/api/reports/{obs_id}", headers=headers1)
        assert rep.status_code == 200
        assert rep.json()["observation_id"] == obs_id
        assert "not clinically validated" in rep.json()["disclaimer"].lower()

        # 10. Logout revokes token
        out = client.post("/api/auth/logout", headers=headers1)
        assert out.status_code == 200
        me_after = client.get("/api/auth/me", headers=headers1)
        assert me_after.status_code == 401
