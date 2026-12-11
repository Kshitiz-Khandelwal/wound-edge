# Reference & Primary Backend Audit (`docs/REFERENCE_BACKEND_AUDIT.md`)

> **Phase 0 Read-Only Forensic Audit** — No application code, schemas, or dependencies were modified.

## 1. Access & Verification Boundary
- **Primary Repository (`Kshitiz-Khandelwal/wound-edge`):** Inspected locally at commit `89c23e20e3773b14e7316a6ef2ade72d81016274` (branch `main`). Remote GitHub sync is **BLOCKED** by `schannel: SEC_E_UNTRUSTED_ROOT (0x80090325)`.
- **Reference Repository (`Maheshkashyap-ux/Miniproject`):** Direct live GitHub fetch is **BLOCKED** by the same TLS proxy error. Findings below are grounded in the verified 08 Dec 2026 audit baseline (`WoundTrack_Edge_Verified_Project_Audit_and_Team_Implementation_Plan.docx`, commit `07abcf413a7f946fd26be744a582c785a122b62e`) and marked `EXTERNAL`.

---

## 2. Primary Repository Backend (`backend/main.py`) — `VERIFIED`

| Area | File / Symbol | Observed Behavior | Limitation / Risk | Status |
| :--- | :--- | :--- | :--- | :--- |
| FastAPI App | `backend/main.py:L7-8` | `FastAPI(title="WoundTrack Edge AI API", version="1.0.0")` with `CORSMiddleware(allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])` | Wildcard CORS with credentials is unsafe for production/authenticated use. | `VERIFIED` |
| Health | `GET /api/health` (`L26-27`) | Returns `{"status":"ok","service":"WoundTrack Edge AI"}` | No DB, model, or storage health checks. | `VERIFIED` |
| Observations List | `GET /api/observations` (`L29-30`) | Returns hardcoded `DEMO` list (`OBS-001`..`OBS-005`) | No SQLite/SQLAlchemy persistence; no patient/wound scoping. | `VERIFIED` |
| Create Observation | `POST /api/observations` (`L32-38`) | Computes `par` against hardcoded `baseline=10.8`; does **not** persist to DB | Ephemeral; trusts client-supplied `area_cm2`, `temperature_c`, `distance_mm`. | `VERIFIED` |
| Image Analyze | `POST /api/analyze` (`L40-45`) | Reads `UploadFile` metadata (`file.filename`), returns static prototype JSON (`confidence: 0.91`, `estimated_area_cm2: 7.2`, `thermal`, `geometry`) | Does **not** decode image, validate MIME/size, or run PyTorch models. | `DEMO ONLY` |
| Auth / Security | `backend/main.py` | None | No user accounts, sessions, RBAC, rate limiting, or private image storage. | `VERIFIED` |
| SSE / Live Events | `backend/main.py` | None | No `GET /api/analysis-runs/{run_id}/events` or async run orchestrator. | `VERIFIED` |
| Approved Docs Check | `docs/` | `INITIAL_REPOSITORY_AUDIT.md`, `DATA_MODEL_AND_ERD.md`, `API_CONTRACTS.md`, `SECURITY_AND_PRIVACY.md`, `ARCHITECTURE_README.md`, `DECISIONS.md` are **absent** | Must be authored/aligned in Phase 1–2 before migrations. | `VERIFIED` |

---

## 3. Reference Repository Backend (`Maheshkashyap-ux/Miniproject`, commit `07abcf4`) — `EXTERNAL`

| Component | Reference Path | Observed / Reported Behavior | Limitation / Security Gap | Status |
| :--- | :--- | :--- | :--- | :--- |
| FastAPI Routes | `src/api/main.py` | Health, patient CRUD, wound CRUD, image analysis/upload, observations/history, model metrics, dashboard summary | Client-supplied observation fields; `/api/model/metrics` reads older report paths; no live local run in this audit. | `EXTERNAL` |
| Upload Handling | `src/api/main.py` | Writes uploads under `data/processed/uploads`, generates mask & overlay files | Missing upload-size limits, MIME/content verification, safe generated filenames, and auth on file serving. | `EXTERNAL` |
| Database Models | `src/database/` | SQLAlchemy SQLite models for `Patient`, `Wound`, `Observation`, `Prediction` | Missing composite ownership checks (`observation.patient_id == wound.patient_id`), `ModelRun`, `CalibrationRecord`, `ConsentRecord`, `AuditLog`. | `EXTERNAL` |
| Longitudinal Logic | `src/longitudinal/healing_trend.py` | Computes baseline and consecutive area change %; rejects zero baseline | Reusable math pattern; datasets lack real longitudinal sequences. | `EXTERNAL` |
| Frontend | `frontend/app.py` | Streamlit app (`st.camera_input`, `st.file_uploader`) | **Do not reuse** (System A owns Next.js 16 frontend). | `EXTERNAL` |

---

## 4. Reuse vs. Rewrite Verdict
- **Reusable:** `src/longitudinal/healing_trend.py` baseline/consecutive delta formula (after adding calibration-state guard); FastAPI + Pydantic + SQLAlchemy 2.0 stack (all installed locally).
- **Must Rewrite:** `backend/main.py` (replace demo stub with layered FastAPI app, SQLAlchemy models, Alembic migrations, auth, private file storage, and SSE run orchestrator); upload validation & serving; metrics loader.
- **Blocked:** Direct line-by-line inspection of `Maheshkashyap-ux/Miniproject` source files until GitHub TLS access or a local clone is available.
