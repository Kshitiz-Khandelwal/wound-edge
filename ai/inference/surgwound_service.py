"""Genuine inference service for SurgWound Healing Status classification."""

from __future__ import annotations

import hashlib
import json
import time
from dataclasses import dataclass, field
from pathlib import Path

import torch
from torchvision import transforms

from ai.inference.pipeline import ValidatedImage
from ai.models.surgwound_classifier import (
    SURGWOUND_CLASSES,
    build_surgwound_classifier,
)


@dataclass
class SurgWoundPrediction:
    status: str  # completed | unavailable | failed
    task: str = "surgwound_healing_status"
    model_id: str | None = None
    promotion_status: str | None = None
    checkpoint_sha256: str | None = None
    predicted_class: str | None = None
    probabilities: dict[str, float] | None = None
    device: str = "cpu"
    input_shape: str | None = None
    inference_time_sec: float | None = None
    warnings: list[str] = field(default_factory=list)
    limitations: list[str] = field(default_factory=list)


def run_surgwound_healing_classification(
    validated: ValidatedImage,
    registry_dir: Path,
    model_id: str = "surgwound-healing-resnet18-v1",
) -> SurgWoundPrediction:
    t0 = time.perf_counter()
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model_dir = registry_dir / model_id
    manifest_path = model_dir / "manifest.json"

    if not manifest_path.exists():
        return SurgWoundPrediction(
            status="unavailable",
            model_id=model_id,
            device=str(device),
            inference_time_sec=round(time.perf_counter() - t0, 4),
            warnings=[f"Manifest not found at {manifest_path.name}; SurgWound inference unavailable."],
        )

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    ckpt_path = model_dir / manifest.get("checkpoint_path", "checkpoint.pth")
    if not ckpt_path.exists():
        return SurgWoundPrediction(
            status="unavailable",
            model_id=model_id,
            promotion_status=manifest.get("promotion_status"),
            device=str(device),
            inference_time_sec=round(time.perf_counter() - t0, 4),
            warnings=["Trained SurgWound checkpoint file is missing; inference unavailable."],
            limitations=manifest.get("limitations", []),
        )

    actual_sha = hashlib.sha256(ckpt_path.read_bytes()).hexdigest()
    expected_sha = manifest.get("checkpoint_sha256")
    if expected_sha and actual_sha != expected_sha:
        return SurgWoundPrediction(
            status="failed",
            model_id=model_id,
            device=str(device),
            inference_time_sec=round(time.perf_counter() - t0, 4),
            warnings=["Checkpoint SHA-256 mismatch; refusing to load unverified weights."],
        )

    input_size = tuple(manifest.get("input_size", [224, 224]))
    norm = manifest.get("normalization", {})
    mean = norm.get("mean", [0.485, 0.456, 0.406])
    std = norm.get("std", [0.229, 0.224, 0.225])

    tf = transforms.Compose([
        transforms.Resize(input_size),
        transforms.ToTensor(),
        transforms.Normalize(mean, std),
    ])
    tensor = tf(validated.pil_rgb).unsqueeze(0).to(device)

    model, _ = build_surgwound_classifier(pretrained=False)
    model.load_state_dict(torch.load(ckpt_path, map_location=device, weights_only=True))
    model = model.to(device)
    model.eval()

    with torch.no_grad():
        logits = model(tensor)
        probs = torch.softmax(logits, dim=1)[0].cpu().tolist()

    label_map = manifest.get("label_mapping", {"0": "Not Healed", "1": "Healed"})
    classes = [label_map.get(str(i), SURGWOUND_CLASSES[i]) for i in range(len(probs))]
    pred_idx = int(max(range(len(probs)), key=lambda i: probs[i]))
    prob_dict = {classes[i]: round(float(probs[i]), 4) for i in range(len(probs))}

    return SurgWoundPrediction(
        status="completed",
        model_id=model_id,
        promotion_status=manifest.get("promotion_status", "candidate"),
        checkpoint_sha256=actual_sha,
        predicted_class=classes[pred_idx],
        probabilities=prob_dict,
        device=str(device),
        input_shape=str(list(tensor.shape)),
        inference_time_sec=round(time.perf_counter() - t0, 4),
        warnings=[
            "Surgical-wound Healing Status attribute classification only — not a segmentation mask, infection diagnosis, or clinical clearance."
        ],
        limitations=manifest.get("limitations", []),
    )
