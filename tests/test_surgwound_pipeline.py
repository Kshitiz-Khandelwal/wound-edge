"""Tests for SurgWound dataset manifest, metrics, inference, and FastAPI endpoint."""

from __future__ import annotations

import csv
import io
import json
import os
import sys
from pathlib import Path

from fastapi.testclient import TestClient
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ["DATABASE_URL"] = f"sqlite:///{(REPO_ROOT / 'database' / 'test_woundtrack.db').as_posix()}"

from ai.inference.pipeline import validate_and_decode_image  # noqa: E402
from ai.inference.surgwound_service import run_surgwound_healing_classification  # noqa: E402
from app.db import Base, engine  # noqa: E402
from main import app  # noqa: E402
from scripts.train_surgwound import compute_binary_metrics  # noqa: E402


def _make_png_bytes(width: int = 240, height: int = 240) -> bytes:
    img = Image.new("RGB", (width, height), color=(180, 125, 110))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_surgwound_manifest_and_split_integrity():
    manifest_csv = REPO_ROOT / "datasets" / "surgwound" / "manifests" / "surgwound_healing_manifest.csv"
    assert manifest_csv.exists(), "SurgWound manifest CSV missing"
    with manifest_csv.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    assert len(rows) == 686
    train_shas = {r["sha256"] for r in rows if r["split"] == "train"}
    val_shas = {r["sha256"] for r in rows if r["split"] == "val"}
    test_shas = {r["sha256"] for r in rows if r["split"] == "test"}

    assert len(train_shas & val_shas) == 0
    assert len(train_shas & test_shas) == 0
    assert len(val_shas & test_shas) == 0


def test_binary_metrics_computation():
    m = compute_binary_metrics([0, 0, 1, 1], [0, 1, 1, 1], [0.1, 0.6, 0.8, 0.9])
    assert m["accuracy"] == 0.75
    assert m["confusion_matrix"] == [[1, 1], [0, 2]]
    assert m["roc_auc"] == 1.0


def test_surgwound_missing_checkpoint_is_honestly_unavailable(tmp_path: Path):
    validated = validate_and_decode_image(_make_png_bytes())
    pred = run_surgwound_healing_classification(validated, tmp_path)
    assert pred.status == "unavailable"
    assert pred.predicted_class is None
    assert pred.probabilities is None


def test_surgwound_real_checkpoint_and_api_endpoint():
    ckpt = REPO_ROOT / "models" / "registry" / "surgwound-healing-resnet18-v1" / "checkpoint.pth"
    assert ckpt.exists(), "Trained SurgWound checkpoint missing"

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    with TestClient(app) as client:
        # Invalid file rejected
        bad = client.post(
            "/api/surgwound/classify",
            files={"file": ("bad.png", b"not-an-image", "image/png")},
        )
        assert bad.status_code == 400

        # Valid RGB image returns genuine ResNet-18 probabilities & metadata
        res = client.post(
            "/api/surgwound/classify",
            files={"file": ("sample.png", _make_png_bytes(), "image/png")},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["task"] == "surgwound_healing_status"
        assert body["status"] == "completed"
        assert body["predicted_class"] in ("Not Healed", "Healed")
        assert abs(sum(body["probabilities"].values()) - 1.0) < 1e-2
        assert body["model_id"] == "surgwound-healing-resnet18-v1"
        assert body["checkpoint_sha256"] is not None
