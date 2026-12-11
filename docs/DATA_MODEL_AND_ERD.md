# Data Model & Entity-Relationship Diagram (`DATA_MODEL_AND_ERD.md`)

**Status:** `PROPOSED` (Phase 1 Revised — Pending Human Approval; **No database or migrations exist yet**)  
**Target Database:** SQLite (development/prototype) with `PRAGMA foreign_keys = ON`, compatible with PostgreSQL via SQLAlchemy 2.x + Alembic  
**Baseline:** [INITIAL_REPOSITORY_AUDIT.md](INITIAL_REPOSITORY_AUDIT.md)

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o| Patient : "linked account (role=patient)"
    User ||--o{ UserSession : "holds active/revoked sessions"
    User ||--o{ Review : "authors (role=reviewer)"
    User ||--o{ Report : "generates"
    User ||--o{ FollowUpSchedule : "configures"
    User ||--o{ AuditLog : "triggers"
    Patient ||--o{ PatientInvitation : "issued for account linking"
    Patient ||--o{ ConsentRecord : "grants/withdraws"
    Patient ||--o{ Wound : "owns"
    Wound ||--o{ Observation : "tracks (composite FK)"
    Wound ||--o{ FollowUpSchedule : "follows (composite FK)"
    Observation ||--o| ImageAsset : "stores immutable original"
    Observation ||--o{ ModelRun : "executes 0..N runs"
    ImageAsset ||--o| CalibrationRecord : "calibrates"
    Observation ||--o{ Review : "receives 0..N reviews"
    Patient ||--o{ Report : "subject of"
    Wound ||--o{ Report : "scoped to (composite FK)"

    User {
        string id PK "UUIDv4"
        string email UK "Lowercased, unique"
        string password_hash "Argon2id (preferred)"
        string role "patient | reviewer | admin"
        string status "active | suspended | pending_reset"
        datetime created_at
        datetime last_login
    }
    UserSession {
        string id PK "UUIDv4 (jti)"
        string user_id FK "NOT NULL"
        string refresh_token_hash "SHA-256 of opaque token"
        datetime expires_at
        datetime revoked_at "Nullable"
        datetime created_at
    }
    Patient {
        string id PK "UUIDv4"
        string user_id FK "Nullable (reviewer-enrolled); UK"
        string research_subject_id UK "Backend-generated SUBJ-XXXXXXXX"
        string display_name
        datetime created_at
        string status "active | archived"
    }
    PatientInvitation {
        string id PK "UUIDv4"
        string patient_id FK "NOT NULL"
        string token_hash UK "SHA-256 of 256-bit random token"
        string created_by_user_id FK
        datetime expires_at
        datetime redeemed_at "Nullable"
        datetime created_at
    }
    ConsentRecord {
        string id PK "UUIDv4"
        string patient_id FK "NOT NULL"
        string consent_version "e.g. v1.0"
        boolean acknowledged
        datetime granted_at
        datetime withdrawn_at "Nullable"
        string recorded_by_user_id FK
    }
    Wound {
        string id PK "UUIDv4"
        string patient_id FK "NOT NULL; UNIQUE(id, patient_id)"
        string label "Human-readable (e.g. Left heel)"
        string anatomical_site
        date onset_date "Nullable"
        string onset_source "patient_reported | reviewer_recorded | verified_doc | approximate | unknown"
        string onset_precision "exact | week | month | unknown"
        string baseline_observation_id FK "Nullable; same-wound validated"
        string status "active | resolved | archived"
        datetime created_at
    }
    Observation {
        string id PK "UUIDv4"
        string patient_id FK "NOT NULL; composite FK"
        string wound_id FK "NOT NULL; composite FK(wound_id, patient_id)"
        datetime capture_timestamp "Actual photo time"
        string capture_timezone "IANA tz (e.g. Asia/Kolkata)"
        datetime server_receipt_timestamp "UTC server receipt"
        date scheduled_date "Nullable calendar slot"
        boolean is_retrospective "True if uploaded for past date"
        string source_type "patient_upload | clinician_assisted"
        string submitted_by_user_id FK
        string review_status "pending | reviewed | flagged"
        datetime created_at
    }
    ImageAsset {
        string id PK "UUIDv4"
        string observation_id FK "UK; immutable after creation"
        string storage_key "storage/raw/<patient_id>/<wound_id>/<obs_id>.<ext>"
        string mime_type "image/jpeg | image/png | image/webp"
        int file_size_bytes
        int width_px
        int height_px
        string sha256_checksum
        datetime uploaded_at
    }
    CalibrationRecord {
        string id PK "UUIDv4"
        string image_asset_id FK "UK"
        string calibration_status "uncalibrated | verified_marker | estimated_marker | failed"
        string calibration_method "e.g. fiducial_10mm_manual | none"
        float reference_marker_mm "Nullable"
        float measured_marker_px "Nullable"
        float pixels_per_cm "Nullable"
        boolean perspective_corrected "Default false"
        string calibration_quality "high | medium | low | unavailable"
        datetime calibrated_at
    }
    ModelRun {
        string id PK "UUIDv4"
        string observation_id FK "NOT NULL"
        string calibration_id FK "Nullable"
        string model_id
        string model_version
        string checkpoint_id
        string classification_label "Nullable"
        float classification_score "Nullable"
        string mask_storage_key "Nullable"
        float pixel_area "Nullable"
        float physical_area_cm2 "Nullable; only if calibrated"
        string bounding_box_json "Nullable"
        float inference_duration_sec "Nullable"
        string runtime_device "cpu | cuda | unavailable"
        string execution_status "pending | completed | unavailable | failed"
        string error_message "Nullable"
        datetime executed_at
    }
    Review {
        string id PK "UUIDv4"
        string observation_id FK "NOT NULL"
        string reviewer_id FK "NOT NULL"
        string status "approved | needs_retake | flagged"
        string notes
        int version "Append-only sequence per observation"
        datetime reviewed_at
    }
    FollowUpSchedule {
        string id PK "UUIDv4"
        string patient_id FK "NOT NULL; composite FK"
        string wound_id FK "NOT NULL; composite FK(wound_id, patient_id)"
        string frequency_type "every_2_days | every_3_days | weekly | custom"
        int interval_days
        date effective_date
        date end_date "Nullable"
        boolean active
        datetime superseded_at "Nullable; preserves version history"
        string configured_by FK
        datetime created_at
    }
    Report {
        string id PK "UUIDv4"
        string patient_id FK "NOT NULL; composite FK"
        string wound_id FK "NOT NULL; composite FK(wound_id, patient_id)"
        string template_id
        string template_version
        date range_start "Nullable"
        date range_end "Nullable"
        string included_observation_ids_json "Snapshot of included observation IDs"
        string model_versions_json "Snapshot of model versions"
        string output_storage_key
        string generated_by FK
        datetime generated_at
        string status "generated | failed"
    }
    ClinicDirectoryEntry {
        string id PK "UUIDv4"
        string name
        string category
        string address
        float latitude
        float longitude
        string phone "Nullable"
        string website "Nullable"
        string source "osm_overpass | manual_verified"
        string source_identifier "Nullable"
        string source_url "Nullable"
        datetime retrieved_at
        datetime last_verified_at "Nullable"
        string verification_method "Nullable"
        string listing_status "unverified | verified | inactive"
    }
    AuditLog {
        string id PK "UUIDv4"
        string actor_user_id FK "Nullable"
        string action
        string entity_type
        string entity_id
        string metadata_json "No passwords, tokens, or raw PHI"
        datetime created_at
    }
```

---

## 2. Relational Ownership & Composite Foreign Keys

To prevent any application bug from attaching an observation, schedule, or report to a wound owned by a different patient:

1. **Parent Unique Constraint on `Wound`:**
   ```sql
   UNIQUE (id, patient_id)
   ```
2. **Composite Foreign Keys on Child Tables:**
   - `Observation`: `FOREIGN KEY (wound_id, patient_id) REFERENCES Wound(id, patient_id) ON DELETE RESTRICT`
   - `FollowUpSchedule`: `FOREIGN KEY (wound_id, patient_id) REFERENCES Wound(id, patient_id) ON DELETE RESTRICT`
   - `Report`: `FOREIGN KEY (wound_id, patient_id) REFERENCES Wound(id, patient_id) ON DELETE RESTRICT`
3. **SQLite Enforcement & PostgreSQL Compatibility:**
   - SQLite 3.x natively supports composite foreign keys when the parent columns have a `UNIQUE` constraint, provided `PRAGMA foreign_keys = ON;` is executed on every SQLAlchemy connection via an `engine` `connect` event listener.
   - The exact same `UniqueConstraint("id", "patient_id")` and `ForeignKeyConstraint(["wound_id", "patient_id"], ["wound.id", "wound.patient_id"])` declarations in SQLAlchemy 2.x are 100% portable to PostgreSQL.

---

## 3. Baseline Semantics & Same-Wound Validation

- **Four Distinct Concepts (Never Conflated):**
  1. `Wound.onset_date` — When the wound started (with `onset_source` and `onset_precision`).
  2. First documented `Observation` — Earliest `Observation` by `capture_timestamp` for that `wound_id`.
  3. First uploaded photograph — Earliest `ImageAsset.uploaded_at` for that `wound_id`.
  4. `Wound.baseline_observation_id` — Explicitly selected comparison anchor (defaults to the first documented observation if `onset_date` is unknown, and is labeled *"First documented observation (onset unknown)"* in UI).
- **Same-Wound Validation:** `Wound.baseline_observation_id` is validated in the backend service layer (and optionally via a SQLite/PostgreSQL trigger or `CHECK` / composite FK) to guarantee the referenced `Observation.wound_id == Wound.id`. Cross-wound baseline references are rejected with `422 Unprocessable Entity`.

---

## 4. Separation of Observation, Calibration, and ModelRun

- **`Observation`** stores immutable capture/submission facts (`capture_timestamp`, `capture_timezone`, `server_receipt_timestamp`, `scheduled_date`, `is_retrospective`, `source_type`, `submitted_by_user_id`).
- **`ImageAsset`** is immutable after creation (`sha256_checksum` recorded on upload; never overwritten).
- **`CalibrationRecord`** stores marker/scale provenance (`calibration_status`, `calibration_method`, `reference_marker_mm`, `measured_marker_px`, `pixels_per_cm`, `perspective_corrected`, `calibration_quality`, `calibrated_at`) linked `1:1` to `ImageAsset`.
- **`ModelRun`** stores all ML-derived outputs (`model_id`, `model_version`, `checkpoint_id`, `classification_label`, `classification_score`, `mask_storage_key`, `pixel_area`, `physical_area_cm2`, `bounding_box_json`, `inference_duration_sec`, `execution_status`). Multiple `ModelRun` rows per `Observation` allow future model versions to reprocess historical images without mutating the original observation.

---

## 5. Identifier Generation & Collision Handling

- **Primary Keys:** Backend-generated `UUIDv4` (`str(uuid.uuid4())`). Never sequential integers in public APIs.
- **`research_subject_id`:** Backend-generated pseudonymous code (`SUBJ-` + 8 uppercase hex chars from `secrets.token_hex(4)`), enforced `UNIQUE` in DB with automatic retry loop (up to 5 attempts) on collision.
- **Account Linking:** Reviewer-enrolled patients (`user_id IS NULL`) can only be linked to a `User` via a single-use, time-limited `PatientInvitation` (`token_hash`, `expires_at`, `redeemed_at`). Patients cannot claim records by supplying a UUID or `research_subject_id`.

---

## 6. Provenance, History & Deletion Rules

- **History Preservation:** `ModelRun`, `Review` (with `version` counter), and `FollowUpSchedule` (`superseded_at` timestamp) are append-only/versioned; historical records are never overwritten.
- **Consent:** `ConsentRecord` tracks `consent_version`, `granted_at`, and `withdrawn_at`.
- **Report Snapshots:** `Report` freezes `included_observation_ids_json` and `model_versions_json` at generation time.
- **Deletion:** `ON DELETE RESTRICT` on `Patient -> Wound` and `Wound -> Observation` prevents accidental cascading loss; archival uses `status = "archived"`.
- **Indexes:** `ix_wound_patient_id`, `ix_obs_wound_capture (wound_id, capture_timestamp)`, `ix_obs_patient_review (patient_id, review_status)`, `ix_modelrun_obs_exec (observation_id, executed_at)`, `ix_schedule_wound_active (wound_id, active)`.

---

## 7. Migration Strategy

- **Tooling:** Alembic (`backend/alembic/`) with `render_as_batch=True` for SQLite `ALTER TABLE` compatibility.
- **Initial Migration:** `0001_initial_schema.py` creates all 15 tables above. No existing production database exists (`database/` currently contains only `.gitkeep`).
- **Demo Seeding:** Opt-in `scripts/seed_demo.py` only; never auto-seeded in production startup.
