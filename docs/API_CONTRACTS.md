# API Contracts (`API_CONTRACTS.md`)

**Status:** `PROPOSED` (Phase 1 Revised — Pending Human Approval; **Not yet implemented in `backend/main.py`**)  
**Base URL:** `http://localhost:8000/api`  
**Auth:** Bearer JWT (`15 min` TTL) + rotating refresh cookie/token, or `HttpOnly; SameSite=Lax` cookie with `X-CSRF-Token`. Every protected route loads current `User.role` and `User.status` from DB.

---

## 1. Standard Pagination, Sorting & Error Envelope

### List Query Parameters (All Collection Endpoints)
- `limit`: `int` (default `20`, min `1`, max `100`)
- `offset`: `int` (default `0`, min `0`)
- `sort_by`: endpoint-specific allowlisted column
- `sort_dir`: `"asc" | "desc"` (default `"desc"`)

### Paginated Response Wrapper
```json
{
  "items": [],
  "total": 0,
  "limit": 20,
  "offset": 0
}
```

### Standard Error Envelope (`4xx` / `5xx`)
```json
{
  "detail": "Human-readable error message",
  "code": "UNAUTHORIZED | FORBIDDEN | NOT_FOUND | VALIDATION_ERROR | RATE_LIMITED | MODEL_UNAVAILABLE"
}
```

---

## 2. Authentication & Account Linking (`/api/auth/*`)

### `POST /api/auth/register` (Public — Patient Self-Registration)
- **Request:** `{ "email": "string", "password": "string (min 12 chars)", "display_name": "string", "consent_acknowledged": true, "consent_version": "v1.0" }`
- **Behavior:** Hashes password with Argon2id, creates `User(role="patient", status="active")`, `Patient(research_subject_id=generated)`, and `ConsentRecord`. Rate-limited.
- **Response (`201`):** `{ "user_id": "uuid", "role": "patient", "patient_id": "uuid", "access_token": "jwt", "expires_in": 900 }`

### `POST /api/auth/accept-invite` (Public — Reviewer-Enrolled Patient Linking)
- **Request:** `{ "invite_token": "string", "email": "string", "password": "string (min 12 chars)", "consent_acknowledged": true, "consent_version": "v1.0" }`
- **Behavior:** Validates `SHA-256(invite_token)` against unredeemed, unexpired `PatientInvitation`, creates `User(role="patient")`, links `Patient.user_id`, marks `redeemed_at`. Patients **cannot** claim records using `patient_id` or `research_subject_id`.
- **Response (`200`):** `{ "user_id": "uuid", "role": "patient", "patient_id": "uuid", "access_token": "jwt", "expires_in": 900 }`

### `POST /api/auth/login` (Public)
- **Request:** `{ "email": "string", "password": "string" }`
- **Behavior:** Rate-limited (`5 failures / 15 min`). Returns generic `401` (`"Invalid email or password"`) on bad credentials or `403` if `status == "suspended"`. Creates `UserSession`.
- **Response (`200`):** `{ "access_token": "jwt", "expires_in": 900, "user": { "id": "uuid", "role": "patient|reviewer|admin", "patient_id": "uuid|null" } }`

### `POST /api/auth/refresh` & `POST /api/auth/logout` (Authenticated)
- `refresh`: Validates `UserSession` refresh token, rotates token hash, issues new `15 min` JWT.
- `logout`: Sets `UserSession.revoked_at = UTC_NOW` (server-side invalidation). Returns `204 No Content`.

### `POST /api/auth/password-reset/request` & `POST /api/auth/password-reset/confirm`
- Issues single-use `30 min` hashed reset token and revokes all active `UserSession` rows upon password change.

### `GET /api/auth/me` (Authenticated)
- **Response (`200`):** `{ "id": "uuid", "email": "string", "role": "string", "status": "active", "patient_id": "uuid|null" }`

---

## 3. Patients & Wounds (`/api/patients/*`, `/api/wounds/*`)

| Method | Path | Auth & Scope | Request / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/patients` | `reviewer` / `admin` | `?q=&status=&limit=20&offset=0&sort_by=created_at&sort_dir=desc` | Paginated `{ items: PatientSummary[], total, limit, offset }` |
| `POST` | `/api/patients` | `reviewer` / `admin` | `{ "display_name": "string", "consent_acknowledged": true, "consent_version": "v1.0" }` | `201`: `{ "id": "uuid", "research_subject_id": "SUBJ-...", "user_id": null }` |
| `POST` | `/api/patients/{patient_id}/invitations` | `reviewer` / `admin` | `{ "expires_in_hours": 72 }` | `201`: `{ "invitation_id": "uuid", "invite_token": "one-time-secret", "expires_at": "iso8601" }` |
| `GET` | `/api/patients/{patient_id}` | `reviewer` or owning `patient` | Path `patient_id` | `200`: `PatientDetail` (hides `research_subject_id` from `patient` role) or `403` |
| `GET` | `/api/patients/{patient_id}/wounds` | `reviewer` or owning `patient` | `?status=&limit=20&offset=0` | Paginated `WoundSummary[]` |
| `POST` | `/api/wounds` | `patient` (own) or `reviewer` (must pass `patient_id`) | `{ "patient_id": "uuid|null (ignored for patient)", "label": "string", "anatomical_site": "string", "onset_date": "YYYY-MM-DD|null", "onset_source": "string", "onset_precision": "string" }` | `201`: `{ "id": "uuid", "patient_id": "uuid", "label": "string", "status": "active" }` |
| `PATCH` | `/api/wounds/{wound_id}` | `reviewer` / `admin` | `{ "label"?: "string", "anatomical_site"?: "string", "onset_date"?: "date", "onset_source"?: "string", "baseline_observation_id"?: "uuid", "status"?: "string" }` | `200`: Updated `Wound` (validates `baseline_observation_id` belongs to same `wound_id`) |

---

## 4. Observations — Canonical Upload & Analysis (`/api/observations/*`)

### `POST /api/observations` (Canonical Submission Workflow)
- **Auth:** `patient` (must own `wound_id`) or `reviewer` (`source_type` automatically set to `"clinician_assisted"`).
- **Request (`multipart/form-data`):**
  - `wound_id`: `UUID` (required)
  - `file`: RGB image (`.jpg`, `.jpeg`, `.png`, `.webp`, max `10 MB`)
  - `capture_timestamp`: ISO-8601 datetime (required)
  - `capture_timezone`: IANA timezone string (required, e.g. `Asia/Kolkata`)
  - `scheduled_date`: `YYYY-MM-DD` (optional)
  - `is_retrospective`: `boolean` (default `false`)
  - `calibration_status`: `"uncalibrated" | "verified_marker"` (default `"uncalibrated"`)
  - `reference_marker_mm`: `float` (optional)
- **Behavior:**
  1. Resolve authenticated `User` from DB (`active` status required).
  2. Verify `Wound(id=wound_id, patient_id=resolved_patient_id)` exists (`403` if owned by another patient).
  3. Validate MIME, extension, size, and decode image via Pillow (`Image.verify()`).
  4. Save immutable original to `storage/raw/<patient_id>/<wound_id>/<observation_id>.<ext>` and compute `sha256_checksum`.
  5. Record `server_receipt_timestamp = UTC_NOW` separately from `capture_timestamp` and `scheduled_date`.
  6. Execute ML adapter: if no model checkpoint is loaded, create `ModelRun(execution_status="unavailable", runtime_device="unavailable")` with `null` measurements. **Never block saving the observation.**
- **Response (`201`):**
```json
{
  "observation_id": "uuid",
  "wound_id": "uuid",
  "capture_timestamp": "2026-12-11T09:00:00+05:30",
  "server_receipt_timestamp": "2026-12-11T03:30:05Z",
  "is_retrospective": false,
  "source_type": "patient_upload",
  "image_asset": { "id": "uuid", "width_px": 1200, "height_px": 900 },
  "model_run": {
    "id": "uuid",
    "execution_status": "unavailable",
    "message": "Model inference unavailable: no checkpoint loaded in models/",
    "pixel_area": null,
    "physical_area_cm2": null
  }
}
```

### Other Observation Endpoints
- `GET /api/observations` (`reviewer` or owning `patient`): `?wound_id=&patient_id=&review_status=&limit=20&offset=0&sort_by=capture_timestamp&sort_dir=desc`
- `GET /api/observations/{observation_id}`: Full observation, `CalibrationRecord`, `ModelRun[]`, `Review[]`.
- `GET /api/observations/{observation_id}/image`: Streams original image bytes after ownership/role verification.
- `POST /api/observations/{observation_id}/review` (`reviewer`/`admin`): `{ "status": "approved|needs_retake|flagged", "notes": "string" }` → appends new `Review(version=N+1)`.
- `POST /api/analyze`: **`DEPRECATED / LEGACY COMPATIBILITY ONLY`** — Retained only if `frontend/lib/api.ts` needs temporary backward compatibility during migration; returns `execution_status: "unavailable"` with no fabricated metrics.

---

## 5. Schedules, Providers, Reports & Health

- `GET /api/wounds/{wound_id}/schedule`: Returns active `FollowUpSchedule` + computed slots, or `{ "configured": false, "message": "Observation schedule not configured." }`.
- `PUT /api/wounds/{wound_id}/schedule` (`reviewer`/`admin`): `{ "frequency_type": "every_2_days|every_3_days|weekly|custom", "interval_days": 3, "effective_date": "YYYY-MM-DD" }` → marks prior active schedule `active=false, superseded_at=UTC_NOW` and inserts new version.
- `GET /api/providers/nearby` (Authenticated): `?lat=13.1339&lon=77.5681&radius_km=10&category=&limit=20&offset=0` → returns paginated `ClinicDirectoryEntry[]` with `distance_km` (labeled straight-line approximate), `source`, `retrieved_at`, `last_verified_at`, and `listing_status`.
- `POST /api/reports` (`reviewer`/`admin`): `{ "patient_id": "uuid", "wound_id": "uuid", "template_id": "string", "template_version": "string", "range_start": "date|null", "range_end": "date|null" }` → snapshots observation IDs & model versions; returns `Report` metadata.
- `GET /api/reports/{report_id}/download` (`reviewer` or owning `patient`): Streams generated report file.
- `GET /api/health` (Public): `{ "status": "ok", "service": "WoundTrack Edge AI", "database": "ok", "ml_inference": "unavailable" }`.
