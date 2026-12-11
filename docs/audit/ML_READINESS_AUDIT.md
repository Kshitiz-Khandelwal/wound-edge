# ML Readiness Audit (`docs/audit/ML_READINESS_AUDIT.md`)

- **Date:** 2026-12-11
- **Status:** `VERIFIED`

| Capability | Evidence Required | Current State | Status |
| :--- | :--- | :--- | :--- |
| SurgWound Classifier (`ResNet-18`) | Loaded checkpoint + actual inference | `models/registry/surgwound-healing-resnet18-v1/checkpoint.pth` (SHA-256 `e8e0cd80...`) loaded & verified on `finger-abrasion.jpg` (`Not Healed`, `0.8946`) | `VERIFIED` |
| Wound Segmentation (`WoundUNet`) | Loaded segmentation checkpoint + actual mask | Architecture exists (`ai/models/unet.py`), **no trained checkpoint** in `models/registry/` | `BLOCKED` |
| Mask Persistence | Stored artifact retrievable via API | Pipeline & `/artifacts/mask` route implemented; returns `404` until seg checkpoint exists | `PARTIAL` |
| Pixel-Area Calculation | Actual binary mask + pixel count | OpenCV contour + pixel count implemented in `ai/inference/pipeline.py`; `null` when seg unavailable | `PARTIAL` |
| Physical Area (`cm²`) | Valid calibration + pixel area | Guarded (`null` unless `calibration_status == "verified_marker"` and seg mask exists) | `BLOCKED` |
| Longitudinal Comparison | Persisted comparable observations | DB-backed `Observation` history exists; area trend requires segmentation + calibration | `PARTIAL` |
