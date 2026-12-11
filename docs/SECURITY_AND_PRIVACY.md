# Security & Privacy Architecture (`SECURITY_AND_PRIVACY.md`)

**Status:** `PROPOSED` (Phase 1 Revised — Pending Human Approval; **Not yet implemented**)

---

## 1. Password Hashing & Account Security
- **Algorithm:** **Argon2id** (`argon2-cffi` / `passlib[argon2]`) using RFC 9106 recommended parameters (`time_cost=3`, `memory_cost=65536` KiB, `parallelism=4`). `bcrypt` (cost >= 12) is permitted only if Argon2 native bindings are unavailable in a target build environment.
- **Password Policy:** Minimum 12 characters; plaintext passwords are never logged, cached, or returned.
- **Rate Limiting & Lockout:** `POST /api/auth/login` and `POST /api/auth/password-reset/request` are rate-limited (e.g., max 5 failed login attempts per 15 minutes per IP + email key), returning `429 Too Many Requests` (`RATE_LIMITED`) and generic `"Invalid email or password"` on credential mismatch.
- **Account Recovery:** `POST /api/auth/password-reset/request` generates a 256-bit random token stored as `SHA-256` with a `30-minute` expiry. Successful reset revokes all existing `UserSession` rows.

---

## 2. Session Management, JWT Revocation & CSRF
- **Token Lifetime:** Short-lived JWT access token (`15 minutes`, `HS256`, `JWT_SECRET` from environment) + opaque 256-bit rotating refresh token (`7 days`, stored as `SHA-256` hash in `UserSession`).
- **Server-Side Logout & Revocation:** `POST /api/auth/logout` sets `UserSession.revoked_at = UTC_NOW`. Access tokens carry `jti` (matching `UserSession.id`); if immediate access-token revocation is required before the 15-minute expiry, middleware checks `UserSession.revoked_at IS NULL`.
- **Cookie & CSRF Protection (if cookie transport is used):**
  - Refresh/session cookies use `HttpOnly`, `Secure` (in HTTPS), and `SameSite=Lax`.
  - State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) under cookie auth require a matching double-submit `X-CSRF-Token` header validated against a non-HttpOnly CSRF cookie.

---

## 3. Server-Side Authorization & Account Status
- **No Trust in Client Role Toggle:** `frontend/lib/role-context.tsx` demo switcher will be removed/replaced by authenticated session state.
- **Trusted Server-Side State:** On every authenticated request, FastAPI dependency `get_current_user` queries `User` (or a short-TTL server cache invalidated on role/status update) to verify `User.status == "active"` and load the authoritative `User.role`. Suspended accounts (`status == "suspended"`) are rejected immediately with `403 Forbidden`, even with an unexpired JWT.
- **Ownership Enforcement:** UUIDv4 identifiers are never treated as authorization. Every patient-scoped query filters by `current_user.patient_id`, and `Observation`/`FollowUpSchedule`/`Report` tables enforce composite foreign keys `(wound_id, patient_id) -> Wound(id, patient_id)` in the database.

---

## 4. Image Upload Validation & Secure Storage
- **Validation Pipeline:**
  1. Enforce `Content-Length` / stream read cap (`<= 10 MB`).
  2. Check extension allowlist (`.jpg`, `.jpeg`, `.png`, `.webp`) and magic-byte signature.
  3. Decode full image with Pillow (`Image.verify()` + reopen) and enforce safe dimension bounds (e.g., `64x64` to `8192x8192`) to prevent decompression bombs.
  4. Re-encode or strip sensitive GPS/EXIF metadata if required by study protocol while preserving `capture_timestamp` in DB.
- **Storage & Access:** Files are stored outside `frontend/public/` at `storage/raw/<patient_id>/<wound_id>/<observation_id>.<ext>` using backend-generated UUIDs (zero path traversal). Images are served exclusively via `GET /api/observations/{id}/image` with RBAC + ownership checks.

---

## 5. Audit Logging & Retention
- `AuditLog` records `auth.login_failed`, `auth.login_success`, `auth.logout`, `patient.enrolled`, `patient.invited`, `wound.created`, `observation.uploaded`, `schedule.updated`, `review.submitted`, `report.generated`, and `consent.withdrawn`.
- **Exclusions:** Passwords, JWTs, refresh tokens, invite tokens, and raw image bytes are strictly excluded from `AuditLog` and application logs.
- **Access & Retention:** `AuditLog` is append-only and readable only by `admin` (or authorized compliance reviewers); retention follows the study protocol configuration.
