"""Genuine PyTorch + OpenCV wound image validation, preprocessing, and inference."""

from __future__ import annotations

import hashlib
import io
import json
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

import cv2
import numpy as np
import torch
from PIL import Image, ImageOps

from ai.models.classifier import build_wound_classifier
from ai.models.unet import WoundUNet

CLASSES = ("Healthy", "Wound")


@dataclass
class ValidatedImage:
    pil_rgb: Image.Image
    width: int
    height: int
    mime_type: str
    sha256: str
    original_png_bytes: bytes


@dataclass
class InferenceOutput:
    status: str  # completed | unavailable | failed
    device: str
    classifier_version: str | None = None
    classifier_label: str | None = None
    classifier_confidence: float | None = None
    segmenter_version: str | None = None
    input_shape: str | None = None
    output_shape: str | None = None
    pixel_area: int | None = None
    bounding_box: str | None = None
    inference_time_sec: float | None = None
    warnings: list[str] = field(default_factory=list)
    error_message: str | None = None
    artifacts: dict[str, bytes] = field(default_factory=dict)


def validate_and_decode_image(
    raw_bytes: bytes,
    *,
    max_bytes: int = 15 * 1024 * 1024,
    max_dim: int = 8192,
) -> ValidatedImage:
    if not raw_bytes:
        raise ValueError("Uploaded file is empty.")
    if len(raw_bytes) > max_bytes:
        raise ValueError(f"Uploaded file exceeds maximum allowed size ({max_bytes} bytes).")

    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img.verify()
        img = Image.open(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise ValueError("Invalid or corrupted image file.") from exc

    fmt = (img.format or "").upper()
    mime_map = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}
    if fmt not in mime_map:
        raise ValueError(f"Unsupported image format '{fmt or 'unknown'}'. Use JPEG, PNG, or WebP.")

    img = ImageOps.exif_transpose(img).convert("RGB")
    w, h = img.size
    if w < 16 or h < 16 or w > max_dim or h > max_dim:
        raise ValueError(f"Image dimensions {w}x{h} outside allowed bounds (16..{max_dim}).")

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    sha256 = hashlib.sha256(raw_bytes).hexdigest()
    return ValidatedImage(
        pil_rgb=img,
        width=w,
        height=h,
        mime_type=mime_map[fmt],
        sha256=sha256,
        original_png_bytes=buf.getvalue(),
    )


def preprocess_rgb(pil_rgb: Image.Image, target_size: tuple[int, int]) -> tuple[torch.Tensor, bytes]:
    resized = pil_rgb.resize(target_size, Image.Resampling.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    tensor = torch.from_numpy(arr).permute(2, 0, 1).unsqueeze(0).contiguous()
    buf = io.BytesIO()
    resized.save(buf, format="PNG")
    return tensor, buf.getvalue()


def _encode_png(arr_rgb_or_gray: np.ndarray) -> bytes:
    ok, encoded = cv2.imencode(".png", arr_rgb_or_gray)
    if not ok:
        raise RuntimeError("Failed to encode PNG artifact.")
    return encoded.tobytes()


class ModelRegistry:
    """Loads promoted checkpoints from models/registry/manifest.json without fabricating weights."""

    def __init__(self, registry_dir: Path) -> None:
        self.registry_dir = registry_dir
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    def load_models(self) -> tuple[torch.nn.Module | None, torch.nn.Module | None, dict]:
        manifest_path = self.registry_dir / "manifest.json"
        if not manifest_path.exists():
            return None, None, {"available": False, "reason": "No promoted manifest.json in models/registry/."}

        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        cls_cfg = manifest.get("classifier") or {}
        seg_cfg = manifest.get("segmenter") or {}

        cls_model = None
        seg_model = None

        cls_ckpt = cls_cfg.get("checkpoint_path")
        if cls_ckpt:
            p = self.registry_dir / cls_ckpt
            if p.exists():
                cls_model = build_wound_classifier(num_classes=2).to(self.device)
                cls_model.load_state_dict(torch.load(p, map_location=self.device, weights_only=True))
                cls_model.eval()

        seg_ckpt = seg_cfg.get("checkpoint_path")
        if seg_ckpt:
            p = self.registry_dir / seg_ckpt
            if p.exists():
                base_ch = int(seg_cfg.get("base_channels", 8))
                seg_model = WoundUNet(base_channels=base_ch).to(self.device)
                seg_model.load_state_dict(torch.load(p, map_location=self.device, weights_only=True))
                seg_model.eval()

        return cls_model, seg_model, manifest


def execute_inference_pipeline(
    validated: ValidatedImage,
    registry: ModelRegistry,
    *,
    cls_model_override: torch.nn.Module | None = None,
    seg_model_override: torch.nn.Module | None = None,
    on_stage: Callable[[str, str, str], None] | None = None,
) -> InferenceOutput:
    def emit(stage: str, status: str, detail: str) -> None:
        if on_stage:
            on_stage(stage, status, detail)

    t0 = time.perf_counter()
    device_str = str(registry.device)
    warnings: list[str] = []

    emit("preprocessed", "running", "Resizing and normalizing RGB tensor")
    cls_tensor, cls_png = preprocess_rgb(validated.pil_rgb, (224, 224))
    seg_tensor, _ = preprocess_rgb(validated.pil_rgb, (128, 128))
    artifacts: dict[str, bytes] = {
        "original": validated.original_png_bytes,
        "preprocessed": cls_png,
    }
    emit("preprocessed", "completed", "Prepared [1,3,224,224] and [1,3,128,128] tensors")

    cls_model, seg_model, manifest = (
        (cls_model_override, seg_model_override, {"classifier": {"version": "test-cls"}, "segmenter": {"version": "test-seg", "threshold": 0.5}})
        if (cls_model_override is not None or seg_model_override is not None)
        else registry.load_models()
    )

    if cls_model is None and seg_model is None:
        warnings.append(
            "No promoted model checkpoints found in models/registry/. "
            "Original image is persisted; inference marked unavailable."
        )
        emit("classification", "unavailable", "No classifier checkpoint loaded")
        emit("segmentation", "unavailable", "No segmentation checkpoint loaded")
        return InferenceOutput(
            status="unavailable",
            device=device_str,
            input_shape="[1, 3, 128, 128]",
            warnings=warnings,
            artifacts=artifacts,
            inference_time_sec=round(time.perf_counter() - t0, 4),
        )

    cls_label = None
    cls_conf = None
    if cls_model is not None:
        emit("classification", "running", f"Executing ResNet-18 on {device_str}")
        with torch.no_grad():
            logits = cls_model(cls_tensor.to(registry.device))
            probs = torch.softmax(logits, dim=1)[0]
            idx = int(torch.argmax(probs).item())
            cls_label = CLASSES[idx]
            cls_conf = round(float(probs[idx].item()), 4)
        emit("classification", "completed", f"Predicted {cls_label} ({cls_conf:.2%})")
    else:
        warnings.append("Classifier checkpoint unavailable.")
        emit("classification", "unavailable", "Classifier checkpoint missing")

    pixel_area = None
    bbox_str = None
    output_shape = None
    if seg_model is not None:
        emit("segmentation", "running", f"Executing U-Net segmentation on {device_str}")
        thresh = float((manifest.get("segmenter") or {}).get("threshold", 0.5))
        with torch.no_grad():
            seg_logits = seg_model(seg_tensor.to(registry.device))
            prob_map = torch.sigmoid(seg_logits)[0, 0].cpu().numpy()
        output_shape = f"[1, 1, {prob_map.shape[0]}, {prob_map.shape[1]}]"
        emit("mask_generated", "completed", f"Probability map generated {output_shape}")

        # Restore probability map & binary mask to original (width, height)
        prob_orig = cv2.resize(prob_map, (validated.width, validated.height), interpolation=cv2.INTER_LINEAR)
        binary_mask = (prob_orig >= thresh).astype(np.uint8) * 255
        emit("mask_aligned", "completed", f"Mask aligned to {validated.width}x{validated.height}")

        prob_vis = (np.clip(prob_orig, 0.0, 1.0) * 255).astype(np.uint8)
        artifacts["probability_map"] = _encode_png(prob_vis)
        artifacts["mask"] = _encode_png(binary_mask)

        # Contour extraction, bounding box, and pixel area
        contours, _ = cv2.findContours(binary_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        emit("contour_extracted", "completed", f"Extracted {len(contours)} contour(s)")

        pixel_area = int(np.count_nonzero(binary_mask))
        emit("area_calculated", "completed", f"Pixel area = {pixel_area} px²")

        if contours:
            all_pts = np.vstack(contours)
            x, y, bw, bh = cv2.boundingRect(all_pts)
            bbox_str = f"{bw} × {bh} px (x={x}, y={y})"
        else:
            bbox_str = "0 × 0 px (empty mask)"
            warnings.append("Segmentation returned an empty mask above threshold.")
        emit("bounding_box_calculated", "completed", bbox_str)

        # Semi-transparent terracotta contour overlay on original RGB
        orig_bgr = cv2.cvtColor(np.asarray(validated.pil_rgb), cv2.COLOR_RGB2BGR)
        overlay_bgr = orig_bgr.copy()
        mask_bool = binary_mask > 0
        overlay_bgr[mask_bool] = (
            0.55 * overlay_bgr[mask_bool] + 0.45 * np.array([70, 94, 184])
        ).astype(np.uint8)
        cv2.drawContours(overlay_bgr, contours, -1, (255, 255, 255), 2)
        if contours:
            cv2.rectangle(overlay_bgr, (x, y), (x + bw, y + bh), (255, 255, 255), 2)
        artifacts["overlay"] = _encode_png(overlay_bgr)
    else:
        warnings.append("Segmentation checkpoint unavailable.")
        emit("segmentation", "unavailable", "Segmentation checkpoint missing")

    elapsed = round(time.perf_counter() - t0, 4)
    emit("result_assembled", "completed", f"Completed in {elapsed}s")

    return InferenceOutput(
        status="completed",
        device=device_str,
        classifier_version=(manifest.get("classifier") or {}).get("version"),
        classifier_label=cls_label,
        classifier_confidence=cls_conf,
        segmenter_version=(manifest.get("segmenter") or {}).get("version"),
        input_shape="[1, 3, 128, 128]",
        output_shape=output_shape,
        pixel_area=pixel_area,
        bounding_box=bbox_str,
        inference_time_sec=elapsed,
        warnings=warnings,
        artifacts=artifacts,
    )
