# Segmentation Failure Analysis (`docs/audit/SEGMENTATION_FAILURE_ANALYSIS.md`)

- **Date:** 2026-12-11
- **Status:** `VERIFIED`

## Root Cause of Missing Segmentation Mask
- **Primary Cause (#1 on diagnostic checklist):** **Checkpoint absent.** `models/registry/` contains only `surgwound-healing-resnet18-v1` (classification), and `models/segmentation/` contains only `.gitkeep`.
- **Pipeline Verification:** `ai/inference/pipeline.py` (`execute_inference_pipeline`) was verified with synthetic `WoundUNet` weights in `pytest` (`test_inference_pipeline_with_real_pytorch_models` — PASSED) and produces aligned `(W, H)` binary masks, contours, bounding boxes, and overlays.
- **Honest Behavior Today:** When `ModelRegistry.load_models()` finds no `manifest.json` for segmentation, it returns `status="unavailable"` and `pixel_area=None`, `mask_url=None`, `overlay_url=None`.
- **Unblock Requirement:** Acquire & audit **Lower Limb V3** (`10.17632/hsj38fwnvr.3`, `CC BY 4.0`) or **CO2Wounds** binary masks, train `WoundUNet` / `ResNet34-UNet`, and register the promoted checkpoint in `models/registry/`.
