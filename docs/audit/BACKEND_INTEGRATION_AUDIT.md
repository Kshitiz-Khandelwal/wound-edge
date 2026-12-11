# Backend Integration Audit (`docs/audit/BACKEND_INTEGRATION_AUDIT.md`)

- **Date:** 2026-12-11
- **Status:** `VERIFIED`
- **Base URL:** `http://127.0.0.1:8000/api`
- **CORS:** Allowlist (`http://localhost:3000,http://127.0.0.1:3000`)

| Feature | Endpoint | Request | Response | Tested | Result |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Health | `GET /api/health` | None | `{ status, service, database, ml_inference, models_loaded }` | Yes | `200 OK` (`VERIFIED`) |
| Authentication | `POST /api/auth/register`, `/login`, `/logout`, `GET /me` | JSON email/password/display_name | `{ user_id, role, patient_id, access_token, user }` | Yes | `201 / 200 / 401` (`VERIFIED`) |
| Image Upload & Observation | `POST /api/observations` | Multipart `wound_id`, `file`, `capture_timestamp`, `calibration_status` | `ObservationDetail` (`id`, `image_asset`, `model_run`) | Yes | `201 Created` (`VERIFIED`) |
| Observation History | `GET /api/observations`, `GET /api/observations/{id}` | Query filters / path ID | Paginated `ObservationDetail[]` | Yes | `200 OK` (`VERIFIED`) |
| Model Run | `GET /api/analysis-runs/{run_id}` | Path `run_id` | `{ status, classifier_label, classifier_confidence, pixel_area: null }` | Yes | `200 OK` (`VERIFIED`) |
| SSE Stream | `GET /api/runs/{run_id}/events` | Path `run_id` | `text/event-stream` (`image_received` → `surgwound_classification` → `done`) | Yes | `200 OK` (`VERIFIED`) |
| Segmentation Artifact | `GET /api/analysis-runs/{run_id}/artifacts/{type}` | Path `run_id`, `artifact_type` | `404` for `mask`/`overlay` (no seg checkpoint); `200` for `original` | Yes | `404 / 200` (`VERIFIED`) |
| Review | `POST /api/observations/{id}/review` | `{ status, notes }` (reviewer role) | `{ id, status, reviewed_at }` | Yes | `200 OK` (`VERIFIED`) |
| Reports | `GET /api/reports/{observation_id}` | Path `observation_id` | Structured report JSON with disclaimer & history | Yes | `200 OK` (`VERIFIED`) |
