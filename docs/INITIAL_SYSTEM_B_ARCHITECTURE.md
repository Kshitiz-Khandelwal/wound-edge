# Initial System B Architecture Proposal (`docs/INITIAL_SYSTEM_B_ARCHITECTURE.md`)

> **Phase 0 Proposed Architecture** — Pending human review and approval before Phase 1/2 implementation.

## 1. Runtime Separation
1. **Product Application Backend (FastAPI):**
   - Owns authentication, RBAC (`patient` vs `reviewer`/`clinician`), patient/wound/observation/consent/schedule CRUD, private image storage, audit logging, and analysis run orchestration.
   - Persists immutable original observations even if inference is unavailable.
2. **Dedicated Inference Service (Python / PyTorch):**
   - Owns image decoding, MIME/dimension validation, EXIF orientation correction, preprocessing, model registry loading (explicit promoted version + checksum), classification, segmentation, mask restoration to original coordinate space, contour/bounding-box/pixel-area calculation, and honest `unavailable` / `failed` states.
   - Runs on CPU by default and uses CUDA GPU when verified available.
3. **Independent Training & Evaluation Pipeline (Offline / Colab / Job Worker):**
   - Owns dataset manifests, split hashing, reproducible training, validation-Dice checkpoint selection, independent test evaluation, and `models/registry/<model_id>/manifest.json` generation. Never runs inside HTTP requests.

## 2. Live Analysis Event Streaming (SSE)
- **Transport:** Server-Sent Events (`GET /api/analysis-runs/{run_id}/events`) with event IDs, sequence numbers, and timestamps, decoupled from browser connection so inference completes even if the client disconnects.
- **Endpoints (to align with `docs/API_CONTRACTS.md` in Phase 1–2):**
  - `POST /api/observations` — Validates & stores immutable original image + observation, enqueues analysis run, returns `observation_id` and `run_id`.
  - `GET /api/analysis-runs/{run_id}` — Current run state (`pending | running | completed | failed | unavailable`), device, model version, and metrics.
  - `GET /api/analysis-runs/{run_id}/events` — Real-time SSE stage stream (`uploaded → decoded → normalized → resized → classifier → segmenter → mask_aligned → contour_bbox → pixel_area → ready`).
  - `GET /api/analysis-runs/{run_id}/artifacts/{artifact_type}` — Authorized retrieval of `original`, `mask`, `overlay`, or `preprocessed` artifacts.

## 3. System A vs. System B Ownership Boundary
- **System A (Frontend):** Next.js 16 App Router, design system, landing page, role views, `ImageCanvas` presentation, SSE client consumer.
- **System B (Backend & ML):** FastAPI, SQLAlchemy/Alembic, Auth/RBAC, private storage, PyTorch inference service, SSE run orchestrator, training/evaluation pipeline, CI/CD.
