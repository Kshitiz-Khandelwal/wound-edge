# Frontend Implementation Plan (`FRONTEND_IMPLEMENTATION_PLAN.md`)

**Owner:** System A  
**Status:** `PROPOSED` (Phase 0 — Pending Approval)

---

## 1. Branch & PR Strategy
- Primary repo: `Kshitiz-Khandelwal/wound-edge`. Never commit directly to `main`.
- Feature branches per phase:
  - `ui/design-system-and-sidebar` (Phases 2, 14)
  - `ui/landing-page` (Phase 3 — structural prep now, final art direction after user references)
  - `ui/auth-and-onboarding` (Phase 4)
  - `ui/patient-dashboard-and-capture` (Phases 5, 6)
  - `ui/live-analysis-and-segmentation` (Phases 7, 8)
  - `ui/calendar-and-longitudinal` (Phases 9, 10)
  - `ui/reviewer-and-directory` (Phases 11, 12)
  - `ui/reports-and-qa` (Phases 13, 15, 16)
- Every PR runs `npm run lint`, `npx tsc --noEmit`, `npm run build`, and frontend tests, and updates `docs/PROGRESS.md` + `tasks/FRONTEND_REVIEW_REPORT.md`.

---

## 2. File-by-File Phased Plan

| Phase | Target Files | System B Dependency | Approval Gate |
| :--- | :--- | :--- | :--- |
| **0 (Current)** | `docs/FRONTEND_*.md`, `docs/DESIGN_SYSTEM.md`, `tasks/FRONTEND_*.md` | None | **Gate 0: Approve Audit & Plan** |
| **1–2** | `globals.css`, `components/ui/primitives.tsx`, `components/feedback/BandageLoader.tsx`, `components/layout/AppShell.tsx` (fix sidebar overlap) | None | — |
| **3** | `app/page.tsx`, `components/landing/*` | None | **Gate: User Visual References** for final art direction |
| **4** | `app/login/page.tsx`, `app/register/page.tsx`, `app/accept-invite/page.tsx`, `lib/auth-context.tsx` (replace `role-context.tsx`) | System B `/api/auth/*` | **Gate: Auth Contract** |
| **5–6** | `app/dashboard/page.tsx`, `app/assessment/page.tsx`, `components/patient/*`, `components/observation/*`, `lib/api.ts` | System B `/api/patients/*`, `/api/wounds/*`, `/api/observations` | — |
| **7–8** | `app/analysis/[runId]/page.tsx`, `components/image-analysis/*`, `components/segmentation/SegmentationCanvas.tsx` (remove static SVG) | System B SSE stream + mask/contour contract | **Gate: SSE & Mask Contract** |
| **9–10** | `components/calendar/ObservationCalendar.tsx`, `components/charts/LongitudinalAreaChart.tsx`, `app/follow-up/page.tsx` | System B `/api/wounds/{id}/schedule` | — |
| **11–12** | `app/patients/page.tsx`, `app/patients/[id]/page.tsx`, `app/review/page.tsx`, `components/providers/ProviderDirectory.tsx` | System B `/api/providers/nearby`, `/api/observations/{id}/review` | **Gate: Provider Source** |
| **13** | `app/reports/page.tsx`, `components/reports/*` | System B `/api/reports/*` | **Gate: User Report Template** |
| **14–16** | Responsive/a11y polish, Vitest/Playwright tests, `tasks/FRONTEND_REVIEW_REPORT.md` | Live System B integration | **Gate: Final QA & Merge** |
