# System B Implementation Progress (`docs/PROGRESS.md`)

## Milestone 1 — Functional Backend, PyTorch Inference Pipeline, SSE & Tests
- **Branch:** `backend/core-api-and-inference`
- **Base Commit SHA:** `89c23e20e3773b14e7316a6ef2ade72d81016274`
- **Objective:** Replace the 45-line FastAPI demo stub with a persistent SQLAlchemy backend, bcrypt/JWT authentication, private image storage, genuine PyTorch/OpenCV inference pipeline, SSE live analysis events, report data API, and automated pytest suite.

### Files Created / Modified
- `backend/app/config.py`, `backend/app/db.py`, `backend/app/models.py`, `backend/app/security.py`, `backend/app/orchestrator.py`, `backend/app/routes.py`, `backend/main.py`, `backend/requirements.txt`
- `ai/models/unet.py`, `ai/models/classifier.py`, `ai/inference/pipeline.py`
- `tests/test_backend_and_inference.py`
- `.gitignore` (ignores `storage/private/`, `database/*.db`, `*.tsbuildinfo`)

### Known Limitations & Blockers
- **Model Checkpoints (`BLOCKED`):** No trained `.pth` weights exist in `models/registry/` on this host. Inference honestly reports `status="unavailable"` until checkpoints or datasets are provided.
- **GPU Training (`BLOCKED`):** Local machine is CPU-only (`CUDA available: False`), and raw datasets (`lower_limb_v3`, `co2wounds`, `surgwound`) are not present on this host.
- **GitHub Push (`BLOCKED`):** Remote push to `github.com/Kshitiz-Khandelwal/wound-edge` is blocked in this sandbox by `schannel: SEC_E_UNTRUSTED_ROOT (0x80090325)`.
