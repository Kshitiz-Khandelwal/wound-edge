# WoundTrack Edge — Redesign Audit (`docs/REDESIGN_AUDIT.md`)

## 1. Existing Architecture
- **Frontend Framework:** Next.js `16.3.8` (App Router), React `19.2.0`, TypeScript `^5.0.0`, Tailwind CSS `^4.0.0`, `lucide-react` `^0.468.0`.
- **Entry & Dev URL:** `http://localhost:3000` (`npm run dev` / `npm run start`).
- **Backend (`backend/main.py`):** FastAPI `1.0.0` exposing:
  - `GET /api/health` — returns `{ status, service }`
  - `GET /api/observations` — returns `{ items: DEMO }` (`id`, `date`, `area`, `temp`, `distance`, `par`, `state`)
  - `POST /api/observations` — accepts `{ patient_id, wound_id, area_cm2, temperature_c, distance_mm, quality, note }`
  - `POST /api/analyze` — accepts `UploadFile`, returns `{ filename, segmentation: { status, confidence, estimated_area_cm2 }, thermal, geometry, monitoring_state, message }`
- **AI / Tests / Docs:** `ai/README.md`, `tests/.gitkeep`, `docs/ARCHITECTURE.md` (no training code or backend files are modified in this redesign).

## 2. Existing Pages & Components (Pre-Upgrade Baseline)
- **Routes:** `/`, `/dashboard`, `/patients`, `/assessment`, `/review`, `/follow-up`, `/analytics`, `/reports`, `/settings`.
- **Components:** `AppShell`, `SideNav`, `PageHeader`, `ImageCanvas`, `AreaChart`, `AssessmentSummary`, `Timeline`, `CompareViewer`, and UI primitives (`MetricCard`, `StatusBadge`, `DataTable`, `EmptyState`, `Alert`, `Toast`, `Dialog`, `Stepper`, `Skeleton`, `CalibrationStatus`, `MeasurementFact`, `PrototypeBanner`).
- **Typed Layer:** `lib/types.ts`, `lib/format.ts`, `lib/api.ts`.

## 3. Gaps Identified Against Master Specification
1. **Visual Identity ("Modern Clinical Field Journal"):**
   - Current palette uses `#F8F5F0` / `#B85C43` with sans-serif headings only; needs refined field-journal tokens (`#F6F2E9` warm paper, `#EFE7DA` secondary paper, `#30241F` charcoal, `#B85E46` terracotta, `#78836B` sage/olive), editorial display serif + readable sans hierarchy, and restrained scrapbook accents (layered paper cards, small annotation tags, subtle tape details).
   - `BandageMark` currently uses a single bandage; must be upgraded to a cohesive **two-crossing-bandages** logo mark (`BrandLogo` + `app/icon.svg` favicon).
2. **Asset Library (`public/assets/`):**
   - No `public/assets/` library or `ASSET_MANIFEST.md` exists yet; `ImageCanvas` uses inline SVG only. Need organized `public/assets/` categories (Brand, Clinical Photography, Analysis Sets, Illustrations, Textures) with verified licenses and manifest.
3. **Landing Page (`/`):**
   - Needs the editorial `"Every wound has a story. Track every change."` hero, 3-step `Capture → Analyze → Review` section, **Scroll-Driven Healing Story** (pinned/sticky 5-stage hand/arm + bandage storytelling sequence with `prefers-reduced-motion` fallback), Latest Analysis Showcase, Technology (verified repo components), Validation & Limitations, and Final CTA.
4. **Two Distinct Role Experiences:**
   - Currently only one researcher/reviewer view exists. Need a clearly-labelled **Demo Role Switcher** separating **Patient / User View** (plain language, latest observation, follow-up reminder, simple history, capture CTA, zero internal model metrics) from **Doctor / Reviewer View** (triage queue, 4 summary cards, recent assessments, follow-ups, trend, review queue).
5. **Workspace & Capture/Review Enhancements:**
   - Desktop sidebar needs an interactive expand/collapse toggle (not just fixed `272px`) + explicit "Back to Landing" navigation.
   - `/assessment` needs a clear 7-step flow with immediate uploaded image preview (filename, dimensions, Replace/Remove/Retake) and `/review` must pass the actual uploaded image into `ImageCanvas` with **Zoom / Reset Zoom / Opacity / Split View**.

## 4. Files to Preserve Unchanged
- `backend/main.py`, `backend/requirements.txt`, `backend/Dockerfile`
- `ai/README.md`, `docker-compose.yml`, `package.json` (no unnecessary dependencies)

## 5. Risks & Mitigations
- **Offline font / external asset risk:** Avoid `next/font/google` network fetches during build; use self-contained font stacks and local downloaded/verified assets in `public/assets/` (never hotlink external URLs).
- **Medical & Calibration honesty:** Never present generated illustrations as real patient photos, never present classification/segmentation scores as clinical diagnoses, and never display `cm²` without verified calibration provenance.
