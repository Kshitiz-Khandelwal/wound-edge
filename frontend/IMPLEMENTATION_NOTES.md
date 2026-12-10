# IMPLEMENTATION_NOTES.md

## 1. Existing Architecture Found
- **Framework:** Next.js `16.3.8` (App Router), React `19.2.0`, Tailwind CSS `^4.0.0`, `lucide-react` `^0.468.0`, TypeScript `^5.0.0`.
- **Previous Frontend State:** Single dark-mode glassmorphic `app/page.tsx` (`#07111f` / cyan glow) with local tab switching (`Overview`, `Observations`, `Trajectory`, `Review`, `Reports`) and hardcoded sample data. No `components/` or `lib/` layer existed.
- **Backend (`../backend/main.py`):** FastAPI service exposing `GET /api/health`, `GET /api/observations`, `POST /api/observations`, and `POST /api/analyze`. Left completely unmodified.

## 2. Changed Routes & Components
- **Design System (`app/globals.css`, `app/layout.tsx`):**
  - Configured `Inter` via `next/font/google`, `tabular-nums`, WCAG AA focus rings, `prefers-reduced-motion` support, and warm linen/terracotta CSS tokens (`#F8F5F0`, `#FFFFFF`, `#241B18`, `#6E625B`, `#B85C43`, `#8F3F2D`, `#2F7A61`, `#A66B16`, `#B42318`, `#E6DED5`).
- **Typed API & Formatters (`lib/types.ts`, `lib/format.ts`, `lib/api.ts`):**
  - Enforces `"Segmentation confidence: XX%"`, `"Physical area unavailable"` when uncalibrated, and visibly labelled `live_api` vs `demo_fallback` metadata.
- **Reusable Primitives & Shell (`components/ui/primitives.tsx`, `components/layout/AppShell.tsx`, `components/wound/ImageCanvas.tsx`, `components/wound/WoundWidgets.tsx`):**
  - `AppShell`, `SideNav` (`272px` desktop off-white with `4px` terracotta active rail, `76px` tablet collapse, mobile drawer + bottom bar), `PageHeader` (`64px`), `MetricCard`, `StatusBadge`, `DataTable`, `EmptyState`, `Alert`, `Toast`, `Dialog`, `Stepper`, `Skeleton`, `ImageCanvas`, `CalibrationStatus`, `MeasurementFact`, `AssessmentSummary`, `CompareViewer`, `Timeline`, `AreaChart`.
- **Pages:**
  - `/` (`app/page.tsx`) — Landing page with 12-column hero, assessment story card, workflow, model output explanation, and prototype disclosure.
  - `/dashboard` (`app/dashboard/page.tsx`) — Triage-first dashboard ("Needs attention" before KPIs, live API + labelled demo fallback, observed area chart, latest assessment).
  - `/patients` (`app/patients/page.tsx`) — Searchable/filterable pseudonymous subjects, protected-data pattern, wound history drawer, add-subject dialog.
  - `/assessment` (`app/assessment/page.tsx`) — Two-step capture/upload, live guidance overlay (no physical ruler), explicit 10 mm marker verification or uncalibrated opt-in, sequential analysis stages with cancel/retry.
  - `/review` (`app/review/page.tsx`) — Dominant `ImageCanvas` (Original / Mask / Overlay + compare slider), measurement facts rail, save gated on overlay review.
  - `/follow-up` (`app/follow-up/page.tsx`) — Visit timeline, lockable side-by-side `CompareViewer`, observed area delta, reviewer flag.
  - `/analytics` (`app/analytics/page.tsx`) — Scoped model/system performance metrics with explicit empty state.
  - `/reports` (`app/reports/page.tsx`) — Printable research summary with calibration provenance and prototype disclaimer.
  - `/settings` (`app/settings/page.tsx`) — Live `/api/health` status check with retry/help path, model versions, retention & display preferences.

## 3. Intentional Deviations & Constraints
- Backend `backend/main.py` was not altered; when the FastAPI server is offline, the frontend visibly labels fallback records as `Demo data (backend offline)`.
- Safe non-PII SVG clinical phantoms are used as illustrative placeholders when no user photograph is uploaded.

## 4. Verification Commands
Run from `WoundTrack_Edge_AI/frontend`:
```bash
npm run lint
npx tsc --noEmit
npm run build
```
