# Initial Repository Audit — WoundTrack Edge

**Audit Date:** 2026-12-11  
**Scope:** Read-only inspection of `Kshitiz-Khandelwal/wound-edge` (Phase 0)  
**Status Labels:** `VERIFIED` | `PARTIAL` | `DEMO ONLY` | `PROPOSED` | `BLOCKED` | `EXTERNAL`

---

## 1. Existing Architecture

- **Frontend (`VERIFIED`):** Next.js `16.3.8` (`frontend/package.json:3`), React `19.2.0`, TypeScript `^5.0.0`, Tailwind CSS `^4.0.0`, `lucide-react` `^0.468.0`. **Note:** There is **no** Streamlit frontend in the repository; the entire UI is Next.js App Router (`frontend/app/`), configured to run on port `3000` (`docker-compose.yml:6-7`, `frontend/package.json:2`).
- **Backend (`VERIFIED` / `DEMO ONLY`):** FastAPI (`backend/main.py:7`) with `uvicorn`, `pydantic`, `python-multipart` (`backend/requirements.txt:1-4`), configured on port `8000` (`docker-compose.yml:3-4`). Currently a **45-line prototype** returning hardcoded `DEMO` records and static JSON.
- **Database (`PROPOSED` / NOT IMPLEMENTED):** `database/` contains only `.gitkeep`. There is **no** SQLite file, **no** SQLAlchemy dependency in `backend/requirements.txt`, and **no** ORM models or migrations.
- **ML / AI Pipeline (`PROPOSED` / NOT IMPLEMENTED):** `ai/README.md:1-2` lists planned modules; `models/fusion/`, `models/segmentation/`, `scripts/`, `datasets/raw/`, `datasets/annotations/`, `storage/raw/`, `storage/processed/` contain only `.gitkeep`. No model weights, preprocessing, or inference code exist in the repo.
- **Frontend–Backend Coupling (`PARTIAL`):** `frontend/lib/api.ts:9-10` targets `NEXT_PUBLIC_API_URL` or `http://localhost:8000`. When offline or on error, it silently falls back to `DEMO_OBSERVATIONS` and `DEMO_PATIENTS` (`frontend/lib/api.ts:12-170`, `254-263`).

---

## 2. Existing Frontend Pages (`frontend/app/`)

| Route | File | Status | Key Findings |
| :--- | :--- | :--- | :--- |
| `/` | `frontend/app/page.tsx` | `VERIFIED` (Static) | Editorial landing page ("Modern Clinical Field Journal"), `HealingStorySection` inline SVG story, `ImageCanvas` showcase with static demo photo. |
| `/dashboard` | `frontend/app/dashboard/page.tsx` | `PARTIAL` / `DEMO ONLY` | Calls `fetchObservations()`; switches between Reviewer Dashboard and Patient Wound Journal based on `RoleContext` (`role === "doctor"` vs `"patient"`). Patient view hardcodes filter `o.patientId === "PT-0104"` (`dashboard/page.tsx:81-83`). |
| `/patients` | `frontend/app/patients/page.tsx` | `DEMO ONLY` | Uses `DEMO_PATIENTS` in local React state (`patients/page.tsx:21`). "Add patient" dialog (`patients/page.tsx:45-74`) requires manual `newId` input and only mutates in-memory state. |
| `/assessment` | `frontend/app/assessment/page.tsx` | `PARTIAL` | Supports file upload (`FileReader` preview + natural dimensions) and `getUserMedia` webcam capture (`assessment/page.tsx:60-109`). Hardcodes `DEMO_PATIENTS` dropdown (`assessment/page.tsx:32-33`). Sends file to `POST /api/analyze` (`lib/api.ts:266-298`), stores result in `sessionStorage("wt_pending_review")`. |
| `/review` | `frontend/app/review/page.tsx` | `PARTIAL` | Reads `sessionStorage("wt_pending_review")` (`review/page.tsx:49`). Displays `ImageCanvas` with static SVG overlay. Save button calls `saveObservation()` (`review/page.tsx:89-94`). |
| `/follow-up` | `frontend/app/follow-up/page.tsx` | `DEMO ONLY` | Hardcodes `DEMO_OBSERVATIONS.filter(o => o.patientId === "PT-0104" && o.woundId === "WD-03")` (`follow-up/page.tsx:25-27`). Has `Timeline` and `CompareViewer`, but no calendar, no schedule frequency, and no nearby medical provider directory. |
| `/analytics` | `frontend/app/analytics/page.tsx` | `DEMO ONLY` | Hardcoded `DATASET_EVALUATIONS` object (`analytics/page.tsx:15-78`) for `lower_limb`, `co2wounds`, `surgwound`, `empty_test` with JSON export. |
| `/reports` | `frontend/app/reports/page.tsx` | `PARTIAL` / `DEMO ONLY` | Filters `DEMO_OBSERVATIONS` by hardcoded `<select>` (`PT-0104`, `PT-0103`, `PT-0102`) (`reports/page.tsx:28-30, 66-68`). Uses browser `window.print()` (`reports/page.tsx:94`). No backend PDF/report persistence or versioning. |
| `/settings` | `frontend/app/settings/page.tsx` | `PARTIAL` | Live `GET /api/health` check (`settings/page.tsx:22-39`). Retention and overlay toggles are local React state only (`settings/page.tsx:18-19`). |

---

## 3. Existing API Endpoints (`backend/main.py`)

| Method | Path | Line(s) | Request | Response | Auth | DB Changes | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | `26-27` | None | `{"status":"ok","service":"WoundTrack Edge AI"}` | None | None | `VERIFIED` |
| `GET` | `/api/observations` | `29-30` | None | `{"items": DEMO}` (5 hardcoded dicts) | None | None | `DEMO ONLY` |
| `POST` | `/api/observations` | `32-38` | `Observation` Pydantic model (`patient_id`, `wound_id`, `area_cm2`, `temperature_c`, `distance_mm`, `quality`, `note`) | `{"id", "area", "par", "state", "created_at"}` using hardcoded `baseline=10.8` | None | None (does not even append to `DEMO`) | `PARTIAL` / `DEMO ONLY` |
| `POST` | `/api/analyze` | `40-45` | `UploadFile` (`file`) | Hardcoded prototype JSON (`confidence: .91`, `estimated_area_cm2: 7.2`, `thermal`, `geometry`, `monitoring_state: "WATCH"`) | None | None | `DEMO ONLY` |

---

## 4. Existing Database Schema

- **Status:** `PROPOSED` (Not implemented).
- No SQLite database, SQLAlchemy models, or Alembic migrations exist (`backend/requirements.txt:1-4`, `database/.gitkeep`).
- Frontend `lib/types.ts:17-54` defines TypeScript interfaces (`ObservationRecord`, `PatientRecord`) with nested `wounds[]`, but no relational enforcement exists.

---

## 5. Existing ML Inference & Mask Flow

- **Backend (`backend/main.py:40-45`):** `POST /api/analyze` does not read image bytes, run preprocessing, load any model, or generate a mask. It returns a static dictionary.
- **Frontend (`frontend/components/wound/ImageCanvas.tsx:179-225`):** Both the "Binary Mask Layer" and "Aligned Terracotta Segmentation Overlay" render a **hardcoded SVG `<path>`** (`M250,152 C288,120...`) and a **hardcoded `<rect x="226" y="126" width="180" height="148"/>`** regardless of the uploaded image.
- **Frontend (`frontend/lib/api.ts:219-242, 280-291`):** Even when `live_api` responds, `api.ts` injects hardcoded `pixelArea: 18442`, `boundingBox: "284 × 198 px"`, `confidence: 0.91`, `inferenceTimeSec: 0.38`, and `modelVersion: "U-Net-Binary v0.9-proto"`.

---

## 6. Existing Authentication & Role Behavior

- **Status:** `DEMO ONLY` (Insecure client-side toggle).
- `frontend/lib/role-context.tsx:17-24` stores `role: "doctor" | "patient"` in React `useState("doctor")`.
- `frontend/components/layout/AppShell.tsx:184-219` renders a "Demo workspace role" toggle (`Reviewer` / `Patient`) in the sidebar.
- There is no sign-up, sign-in, password hashing, JWT/session token, or backend authorization.

---

## 7. Existing Image Assets (`frontend/public/assets/`)

All 6 local raster assets are `VERIFIED` with Wikimedia Commons licenses documented in `frontend/public/assets/ASSET_MANIFEST.md:5-14`:
- `brand/bandages/adhesive-bandage.jpg` (CC BY 4.0)
- `clinical/dressings/surgical-paper-tape.jpg` (CC BY-SA 4.0)
- `clinical/dressings/medical-gauze.jpg` (CC BY-SA 4.0)
- `clinical/wound-photography/arm-abrasion-day0.jpg` (CC BY-SA 3.0)
- `clinical/wound-photography/arm-abrasion-day2.jpg` (CC BY-SA 3.0)
- `clinical/wound-photography/finger-abrasion.jpg` (Attribution)
- Inline SVGs: `BandageMark` (`AppShell.tsx:75-122`), `HealingStorySection.tsx`.

---

## 8. Existing Tests

- **Status:** `BLOCKED` / Not implemented.
- `tests/` contains only `.gitkeep`.
- `frontend/package.json:2` has no `test` script (only `dev`, `build`, `start`, `lint`).
- Note: `frontend` `npm install` previously failed in this environment with `ECONNRESET` (network/proxy issue), so `next` is not yet installed locally in `node_modules`.

---

## 9. Known Layout & Technical Debt

1. **Sidebar Header (`AppShell.tsx:141-170`):** Brand link and collapse button share a `h-16` flex row; when collapsed (`isCompact`), `BandageMark` and `PanelLeftOpen` compete in narrow width and can overlap or clip.
2. **No Persistence:** `POST /api/observations` does not persist anything; `patients/page.tsx` and `follow-up/page.tsx` read static `DEMO_*` arrays.
3. **Timestamps & Calibration:** No capture timezone, retrospective flag, or calibration provenance table exists.
4. **Documentation Gap:** `docs/` has design/implementation notes (`REDESIGN_AUDIT.md`, `DESIGN_SYSTEM.md`, etc.) but lacks WOP-standard `ARCHITECTURE_AND_CODEBASE_MAP.md`, `ENGINEERING_BLUEPRINT.md`, `AGENTS.md`, `docs/MATHEMATICAL_SPECIFICATION.md`, `docs/DATA_MODEL_AND_ERD.md`, `docs/API_CONTRACTS.md`, `docs/DECISIONS.md`, and `tasks/`.
