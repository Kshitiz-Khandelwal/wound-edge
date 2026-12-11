# Architecture Decision Records (`DECISIONS.md`)

## ADR-001: Freeze Phase 0 Audit as Authoritative Baseline
- **Date:** 2026-12-11
- **Status:** Accepted
- **Context:** Initial assumptions expected Streamlit, SQLite/SQLAlchemy, and U-Net/ResNet inference. Phase 0 inspection revealed Next.js 16 + a 45-line FastAPI prototype with hardcoded demo data and static SVG masks.
- **Decision:** Freeze `docs/INITIAL_REPOSITORY_AUDIT.md` as the authoritative baseline; extend Next.js + FastAPI rather than introducing Streamlit.

## ADR-002: Backend-Generated UUIDs & Pseudonymous Research IDs
- **Date:** 2026-12-11
- **Status:** Proposed (Phase 1 Revised)
- **Context:** Frontend `patients/page.tsx` currently asks users to type patient IDs manually.
- **Decision:** Generate all primary keys (`UUIDv4`) on the backend. Maintain `Patient.research_subject_id` (`SUBJ-XXXXXXXX`) as a separate unique pseudonymous identifier with DB uniqueness enforcement and collision retry.

## ADR-003: Argon2id Authentication, Revocable Sessions & DB-Backed RBAC
- **Date:** 2026-12-11
- **Status:** Proposed (Phase 1 Revised)
- **Context:** `RoleProvider` (`doctor` / `patient`) is a client-side `useState` toggle with zero security.
- **Decision:** Hash passwords with Argon2id (`bcrypt` >= 12 only as fallback). Issue `15 min` JWTs paired with revocable `UserSession` refresh tokens (plus `HttpOnly; SameSite=Lax` + CSRF header if cookie mode is used). Every request validates `User.role` and `User.status == "active"` against server-side DB state.

## ADR-004: Honest Inference-Unavailable State & Non-Blocking Observation Persistence
- **Date:** 2026-12-11
- **Status:** Proposed (Phase 1 Revised)
- **Context:** `models/` is empty and `ImageCanvas.tsx` draws a hardcoded SVG path.
- **Decision:** Never fabricate masks, pixel areas, or healing percentages. An unavailable ML model must **not** block saving the `Observation` and immutable `ImageAsset`; record `ModelRun(execution_status="unavailable")` and display an honest inference-unavailable state until real model artifacts are supplied.

## ADR-005: Composite Foreign Keys for Relational Ownership
- **Date:** 2026-12-11
- **Status:** Proposed (Phase 1 Revised)
- **Context:** Service-layer checks alone could allow a bug to link one patient's observation, schedule, or report to another patient's wound.
- **Decision:** Enforce `UNIQUE(id, patient_id)` on `Wound` and composite `FOREIGN KEY(wound_id, patient_id) REFERENCES Wound(id, patient_id)` on `Observation`, `FollowUpSchedule`, and `Report`, with `PRAGMA foreign_keys = ON` in SQLite.

## ADR-006: Canonical `/api/observations` Workflow
- **Date:** 2026-12-11
- **Status:** Proposed (Phase 1 Revised)
- **Context:** Having both `/api/analyze` and `/api/observations` handle uploads risks inconsistent validation and persistence.
- **Decision:** Make `POST /api/observations` the canonical upload, persistence, and inference-trigger endpoint; mark `/api/analyze` deprecated for temporary compatibility only.

## ADR-007: Immutable Observations & Append-Only History
- **Date:** 2026-12-11
- **Status:** Proposed (Phase 1 Revised)
- **Context:** Reprocessing images with future models, updating schedules, or revising reviews must not destroy clinical/research provenance.
- **Decision:** Keep `ImageAsset` immutable, store ML outputs in `ModelRun` (`1:N`), version `Review` (`1:N`) and `FollowUpSchedule` (`superseded_at`), record `ConsentRecord` versions/withdrawals, and snapshot observation/model IDs in `Report`.
