# Frontend Architecture (`FRONTEND_ARCHITECTURE.md`)

**Owner:** System A (Frontend Engineering & Product UI/UX)  
**Status:** `PROPOSED` (Phase 0 Baseline — Pending Approval)

---

## 1. System A / System B Boundary
- **System A Owns:** `frontend/**` (pages, components, hooks, typed API clients, state/auth context, image viewers, charts, frontend tests, frontend docs).
- **System B Owns:** `backend/**`, database, migrations, authentication server, ML inference & model artifacts.
- **Shared Contracts:** `docs/API_CONTRACTS.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/PROGRESS.md`. System A never invents fake backend endpoints or masks mock data as live API output.

---

## 2. Target Route Map (`frontend/app/`)

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Landing page (Modern Clinical Field Journal; final art direction awaits user visual references) |
| `/login` | Public | Email + password sign-in (`POST /api/auth/login`) |
| `/register` | Public | Patient self-registration (`POST /api/auth/register`) |
| `/accept-invite` | Public | Reviewer-enrolled patient account linking (`POST /api/auth/accept-invite`) |
| `/dashboard` | Authenticated | Role-gated: Patient Wound Journal OR Reviewer Work Queue |
| `/patients` | `reviewer` / `admin` | Patient directory, enrollment, invitation generation |
| `/patients/[id]` | `reviewer` / `admin` | Patient profile, multi-wound tabs, schedules, notes, reports |
| `/assessment` | `patient` (or explicit `clinician-assisted`) | Wound selection, calendar slot/retrospective date, camera/file upload |
| `/analysis/[runId]` | Authenticated (owner/reviewer) | Live SSE analysis pipeline viewer & intermediate artifacts |
| `/review` | `reviewer` / `admin` | Segmentation workspace (Original / Contour / Overlay / Split / Mask) & review submission |
| `/follow-up` | Authenticated | Calendar, schedule status, same-wound comparison, nearby provider directory |
| `/analytics` | `reviewer` / `admin` | Dataset-scoped research metrics (honest empty state when unevaluated) |
| `/reports` | Authenticated (scoped) | Template-driven report preview & versioned download (awaits user template) |
| `/settings` | Authenticated | Live `/api/health`, model availability status, preferences |

---

## 3. Target Component Structure (`frontend/components/`)
- `layout/` — `AppShell` (fixed non-overlapping header + collapsible `SideNav` + mobile drawer), `AuthGuard`.
- `feedback/` — `BandageLoader` (reduced-motion safe, real loading only), `EmptyState`, `ErrorRetry`, `Toast`.
- `patient/` — `WoundCard`, `NewWoundDialog`, `ObservationCalendar`, `ConsentNotice`.
- `reviewer/` — `ReviewQueue`, `PatientTable`, `InvitationDialog`, `ScheduleEditor`.
- `observation/` — `CaptureUploadPanel` (file validation + `getUserMedia` + capture timestamp/tz), `RetrospectiveToggle`.
- `image-analysis/` — `LiveAnalysisWorkspace`, `StageTimeline`, `TechnicalMetadataPanel`, `ArtifactViewer` (driven by SSE).
- `segmentation/` — `SegmentationCanvas` (Original, Contour, Overlay, Split, Mask, Zoom/Pan/Opacity).
- `charts/` — `LongitudinalAreaChart` (proportional date x-axis, pixel area default, `cm²` only when calibrated).
- `providers/` — `ProviderDirectory` (Yelahanka default, configurable location/radius, map/list toggle).
- `reports/` — `ReportPreviewShell` (configurable until user supplies fixed template).

---

## 4. Authentication & Live SSE State Flow
- **Auth Context:** Replaces `RoleProvider` demo toggle. Hydrates from `GET /api/auth/me` on load; stores in-memory access token (or relies on `HttpOnly` cookie + `X-CSRF-Token` per System B final choice).
- **SSE Live Analysis:** `useAnalysisStream(runId)` subscribes to System B's SSE endpoint, deduplicates events by sequence/stage ID, handles reconnects by fetching `GET /api/observations/{id}` current state, and terminates cleanly on `completed`, `unavailable`, or `failed`.
