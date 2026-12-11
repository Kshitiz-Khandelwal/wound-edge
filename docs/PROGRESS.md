# System B Implementation Progress (`docs/PROGRESS.md`)

## Milestone 2 — SurgWound Dataset, Training, Registry & Inference Integration
- **Branch:** `ml/surgwound-pipeline` (branched from `backend/core-api-and-inference` at `b566c46`)
- **Dataset:** `xuxuxuxuxu/SurgWound` (`cc-by-sa-4.0`), `686` valid `Healing Status` RGB images (`480` train / `69` val / `137` test), `0` corrupt, `0` cross-split SHA-256 duplicates.
- **Model Trained:** `surgwound-healing-resnet18-v1` (ResNet-18, Epoch 4 best val macro F1 `0.7125`; isolated test macro F1 `0.5849`, accuracy `0.6277`, ROC-AUC `0.6632`). Registered as `candidate` in `models/registry/surgwound-healing-resnet18-v1/manifest.json`.
- **Backend Integration:** Added `ai/inference/surgwound_service.py` and `POST /api/surgwound/classify` with SHA-256 verification and honest `unavailable` fallback.
- **Documentation:** Created `SURGWOUND_DATASET_CARD.md`, `SURGWOUND_DATA_AUDIT.md`, `SURGWOUND_EXPERIMENT_REPORT.md`, `SURGWOUND_MODEL_CARD.md`.

## Milestone 1 — Functional Backend, PyTorch Inference Pipeline, SSE & Tests
- **Branch:** `backend/core-api-and-inference` (`b566c46`)
- Persistent SQLAlchemy backend, bcrypt/JWT auth, private storage, PyTorch U-Net/ResNet-18 pipeline, SSE live events, report API, and 4 passing pytest tests.
- **Remaining Blockers:** Lower Limb V3 and CO2Wounds raw datasets/checkpoints are not yet present on this host; GitHub remote push is blocked by `SEC_E_UNTRUSTED_ROOT`.
