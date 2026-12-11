# WoundTrack Edge — Project Status (`docs/PROJECT_STATUS.md`)

- **Last Verified:** 2026-12-11
- **Active Integration Branch:** `integration/full-stack-v1` (`d357ca6`)

| Subsystem | Status | Notes |
| :--- | :--- | :--- |
| Next.js 16 Frontend (`frontend/`) | `VERIFIED` | 15 routes build cleanly; fake SVG masks removed |
| FastAPI Backend & SQLite (`backend/`) | `VERIFIED` | Auth, patients, wounds, observations, SSE, reviews, reports |
| SurgWound `ResNet-18` Classification | `VERIFIED` | `62.77%` test acc, `0.5849` macro F1 (`candidate`) |
| U-Net Wound Segmentation | `BLOCKED` | Pipeline ready; awaiting Lower Limb V3 / CO2Wounds training |
| Longitudinal Area Graph | `PARTIAL` | Persisted-data-ready; requires segmentation + calibration |
| Clinical Validation | `NOT IMPLEMENTED` | Research prototype only |
