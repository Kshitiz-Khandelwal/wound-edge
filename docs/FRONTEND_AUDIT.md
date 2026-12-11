# Frontend Audit — WoundTrack Edge (System A Phase 0)

**Audit Date:** 2026-12-11  
**Scope:** Read-only inspection of `frontend/` in `Kshitiz-Khandelwal/wound-edge`  
**Labels:** `VERIFIED` | `PARTIAL` | `PROPOSED` | `DEMO ONLY` | `BLOCKED` | `EXTERNAL`

---

## 1. Stack & Build Configuration (`VERIFIED`)
- **Framework:** Next.js `16.3.8` (App Router), React `19.2.0`, TypeScript `^5.0.0` (`strict: true`), Tailwind CSS `^4.0.0` (`@tailwindcss/postcss`), `lucide-react` `^0.468.0` ([frontend/package.json](file:///c:/Users/lenovo/Videos/Desktop/Kshitiz/wound-edge/frontend/package.json#L1-L4), [frontend/tsconfig.json](file:///c:/Users/lenovo/Videos/Desktop/Kshitiz/wound-edge/frontend/tsconfig.json#L1-L40)).
- **Entry & Root Layout:** [frontend/app/layout.tsx](file:///c:/Users/lenovo/Videos/Desktop/Kshitiz/wound-edge/frontend/app/layout.tsx#L1-L23) wraps children in `RoleProvider` and applies `bg-[#F6F2E9] text-[#30241F]`.
- **Testing & Local Install (`BLOCKED`):** No `test` script in `package.json:2`; `npm install` previously failed in this environment with `ECONNRESET`, so `next` is not yet installed in `node_modules/`.

---

## 2. Page & Component Inventory

### Routes (`frontend/app/`)
| Route | File | Status | Current Implementation & Gaps |
| :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | `VERIFIED` (Static) | Editorial hero, `PrototypeBanner`, `HealingStorySection`, `ImageCanvas` showcase. Generic/sparse; uses static demo photo and static SVG contour. Final art direction deferred for user references. |
| `/dashboard` | `app/dashboard/page.tsx` | `PARTIAL` / `DEMO ONLY` | Fetches `/api/observations` with silent fallback to `DEMO_OBSERVATIONS` (`api.ts:254-263`). Switches between Reviewer & Patient views via `RoleContext`; Patient view hardcodes `o.patientId === "PT-0104"` (`dashboard/page.tsx:81-83`). |
| `/patients` | `app/patients/page.tsx` | `DEMO ONLY` | Local `useState(DEMO_PATIENTS)` (`patients/page.tsx:21`). "Add patient" dialog (`patients/page.tsx:45-74`) asks user to type `newId` manually and mutates only React state. No patient detail route (`/patients/[id]`). |
| `/assessment` | `app/assessment/page.tsx` | `PARTIAL` | Real `FileReader` preview + natural dimensions (`60-78`) and `getUserMedia` camera (`89-109`). Hardcodes `DEMO_PATIENTS` (`32-33`), sends to `/api/analyze`, stores result in `sessionStorage("wt_pending_review")`. Missing capture timestamp/tz, retrospective flag, and live SSE progress. |
| `/review` | `app/review/page.tsx` | `PARTIAL` | Reads `sessionStorage("wt_pending_review")` (`49`), renders `ImageCanvas` (hardcoded SVG mask), calls `saveObservation()` (`89-94`). |
| `/follow-up` | `app/follow-up/page.tsx` | `DEMO ONLY` | Hardcodes `PT-0104 / WD-03` (`25-27`). Has `Timeline` and `CompareViewer`, but no calendar, no schedule frequency, and no nearby provider directory. |
| `/analytics` | `app/analytics/page.tsx` | `DEMO ONLY` | Hardcoded `DATASET_EVALUATIONS` (`15-78`) with JSON download. |
| `/reports` | `app/reports/page.tsx` | `PARTIAL` / `DEMO ONLY` | Hardcoded subject `<select>` (`66-68`) + `DEMO_OBSERVATIONS` + `window.print()` (`94`). No template engine or report history. |
| `/settings` | `app/settings/page.tsx` | `PARTIAL` | Live `GET /api/health` check (`22-39`); retention and overlay toggles are local state only (`18-19`). |

### Shared Components (`frontend/components/`)
| Component | File | Status | Findings |
| :--- | :--- | :--- | :--- |
| `AppShell`, `SideNav`, `BandageMark` | `components/layout/AppShell.tsx` | `PARTIAL` | Includes `Demo workspace role` switcher (`184-219`). Header row (`141-170`) places `Link` + `PanelLeftClose/Open` in `h-16 px-3.5` flex-between; in compact mode (`isCompact`), logo and toggle compete in narrow width and can overlap/clip. |
| `ImageCanvas` | `components/wound/ImageCanvas.tsx` | `DEMO ONLY` (Mask) | Zoom (`1x-2.5x`), opacity slider (`15-85%`), split view work (`57-160`), **but** Binary Mask (`180-193`) and Terracotta Overlay (`196-225`) render a **hardcoded static SVG `<path>` and `<rect>`**, not model output. No pan support. |
| `AreaChart`, `Timeline`, `CompareViewer` | `components/wound/WoundWidgets.tsx` | `PARTIAL` | `AreaChart` (`14-80`) plots `areaCm2` with equal index spacing (`i / (n-1)`) rather than proportional date spacing; requires `areaCm2 !== null` (cannot plot pixel-area-only series). |
| `PrototypeBanner`, `StatusBadge`, `CalibrationStatus`, `MetricCard` | `components/ui/primitives.tsx` | `VERIFIED` | Good accessible badge/banner primitives with icons + text (not color-only). Missing branded bandage loading indicator and dedicated empty states per domain. |
| `HealingStorySection` | `components/landing/HealingStorySection.tsx` | `VERIFIED` | Scroll-driven 5-stage SVG story with `prefers-reduced-motion` check (`55-56`). |

---

## 3. Design System Audit
- **Tokens (`frontend/app/globals.css:3-23`):** Warm paper `--bg-canvas: #F6F2E9`, `--bg-surface: #FFFFFF`, `--bg-subtle: #EFE7DA`, `--ink-primary: #30241F`, `--ink-muted: #6B5B53`, `--accent-terracotta: #B85E46`, `--accent-olive: #78836B`, `--border-subtle: #DFD5C5`.
- **Inconsistency (`PARTIAL`):** `primitives.tsx`, `follow-up/page.tsx`, `patients/page.tsx`, and `reports/page.tsx` hardcode slightly different hexes (`#241B18`, `#6E625B`, `#E6DED5`, `#B85C43`) instead of CSS variables or unified tokens from `globals.css`.

---

## 4. Workflow Gap Analysis

### Patient Workflow Gaps
1. **No Authentication / Onboarding:** No `/login`, `/register`, or `/accept-invite` routes; relies on `RoleContext` toggle (`role-context.tsx:18`).
2. **Manual IDs / Hardcoded Subject:** `/dashboard` hardcodes `PT-0104`; `/assessment` uses `DEMO_PATIENTS`; `/patients` asks for manual `newId`.
3. **No Wound Cards / Multi-Wound Isolation:** No patient-owned wound selector or new-wound creation flow.
4. **No Capture Metadata / Retrospective Flag:** `/assessment` does not capture `capture_timestamp`, `capture_timezone`, `scheduled_date`, or `is_retrospective`.
5. **No Live Analysis Stream:** `/assessment` uses a fake sequential stage array (`ANALYSIS_STAGES`) instead of real backend SSE events.
6. **No Observation Calendar:** No calendar UI showing completed, upcoming, missed, pending, and retrospective slots.

### Reviewer Workflow Gaps
1. **No Patient Detail View (`/patients/[id]`):** Drawer/list only, backed by `DEMO_PATIENTS`.
2. **Patient-Facing Capture Exposed:** Sidebar shows `New assessment` for `doctor` role (`AppShell.tsx:43`) instead of separating clinician-assisted capture.
3. **No Schedule Management UI:** Reviewers cannot configure `every 2 days` / `every 3 days` / `weekly` protocols.
4. **No Nearby Provider Directory:** `/follow-up` has no Yelahanka/configurable provider search, radius filter, or map/list view.

---

## 5. Live-Analysis Integration Requirements (System A ↔ System B)
- **Canonical Endpoint:** `POST /api/observations` (replaces `/api/analyze` as primary workflow).
- **SSE Event Stream:** Frontend needs `GET /api/runs/{run_id}/events` (or equivalent in `docs/API_CONTRACTS.md`) emitting stage transitions, timestamps, model metadata, intermediate artifact URLs, and terminal `completed` / `unavailable` / `failed` states.
- **Honest Fallback:** While System B has no model checkpoint loaded, UI must display `ModelRun(execution_status="unavailable")` cleanly without fake progress timers or static SVG contours.

---

## 6. API Dependency Map (`frontend/lib/api.ts`)
- `fetchHealth()` (`172-193`) → `GET /api/health` (`VERIFIED`)
- `fetchObservations()` (`195-264`) → `GET /api/observations` (`DEMO_FALLBACK` + injects hardcoded `pixelArea`/`confidence` even on live response)
- `analyzeWoundImage()` (`266-298`) → `POST /api/analyze` (`DEMO_FALLBACK` + injects hardcoded `pixel_area: 18442`)
- `saveObservation()` (`300+`) → `POST /api/observations`
- **Missing API Clients:** Auth (`/api/auth/*`), Invitations (`/api/auth/accept-invite`), Patients/Wounds (`/api/patients/*`, `/api/wounds/*`), Schedules (`/api/wounds/{id}/schedule`), Reviews (`/api/observations/{id}/review`), Providers (`/api/providers/nearby`), Reports (`/api/reports/*`), SSE stream.

---

## 7. Asset Audit
- `VERIFIED`: 6 local Wikimedia Commons photos in `frontend/public/assets/` documented in `frontend/public/assets/ASSET_MANIFEST.md` (with `CC BY 4.0`, `CC BY-SA 4.0`, `CC BY-SA 3.0`, `Attribution`).
- **Gap:** `docs/ASSET_MANIFEST.md` does not yet mirror/extend `frontend/public/assets/ASSET_MANIFEST.md` with organized `landing/`, `illustrations/`, `interface/`, `backgrounds/`, `diagrams/` folders.

---

## 8. Accessibility & Responsive Audit
- **Good (`VERIFIED`):** `min-h-[44px]` touch targets on most buttons, `aria-pressed`, `aria-label`, `focus-visible` ring (`globals.css:68-71`), `prefers-reduced-motion` media query (`globals.css:99-108`).
- **Issues (`PARTIAL`):**
  1. Collapsed sidebar toggle overlaps/clips brand mark in `AppShell.tsx:141-170`.
  2. `ImageCanvas` lacks keyboard pan/zoom shortcuts and screen-reader status announcements for mode changes.
  3. `AreaChart` uses fixed index spacing and lacks keyboard-accessible data point tooltips.
  4. Dynamic form errors and SSE stage updates need `aria-live="polite"` regions.
