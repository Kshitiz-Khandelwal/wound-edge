# Repository Audit (`docs/audit/REPOSITORY_AUDIT.md`)

- **Date:** 2026-12-11
- **Status:** `VERIFIED`
- **Repository:** `https://github.com/Kshitiz-Khandelwal/wound-edge.git`
- **Current Branch:** `integration/full-stack-v1` (commit `d357ca6`)
- **Other Branches:** `main` (`5724e6d`), `backend/core-api-and-inference` (`b566c46`), `ml/surgwound-pipeline` (`0d882ef`), `ui/cinematic-landing` (`32a5468`), `ui/live-frontend-integration` (`0d6ec79`)

## Stack & Dependencies
- **Frontend (`frontend/`):** Next.js `16.3.8`, React `19.2.0`, TypeScript `^5.0.0`, Tailwind CSS `^4.0.0`, `lucide-react` `^0.468.0`. Build passes (`npm run build` exit code `0`, 15 routes).
- **Backend (`backend/`):** Python `3.14.5`, FastAPI `0.138.1`, Uvicorn `0.49.0`, SQLAlchemy `2.0.51`, `bcrypt 5.0.0`, `PyJWT 2.13.0`.
- **ML (`ai/`):** `torch 2.14.0+cpu`, `torchvision 0.29.0+cpu`, `cv2 5.0.0`, `PIL 12.2.0`, `numpy 2.4.6` (`CUDA available: False`).
- **Tests (`tests/`):** `pytest 9.1.1` — `8 passed in 7.09s` (`test_backend_and_inference.py`, `test_surgwound_pipeline.py`).
