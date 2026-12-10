# Workspace Implementation (`docs/WORKSPACE_IMPLEMENTATION.md`)

- **AppShell (`components/layout/AppShell.tsx`):**
  - Collapsible desktop sidebar (`272px` expanded / `76px` collapsed with tooltips), `76px` tablet rail, mobile drawer + bottom quick bar.
  - Explicit **Public landing page** link and clickable brand logo returning to `/`.
  - **Demo Role Switcher (`lib/role-context.tsx`):** Clearly labelled development-only switcher separating **Doctor / Reviewer View** (`Dashboard`, `Patients`, `New assessment`, `Result review`, `Follow-up`, `Analytics`, `Reports`, `Settings`) from **Patient / User View** (`My Wound Journal`, `Add photo`, `Follow-up`, `Reports`, `Settings`).
- **Pages:**
  - `/dashboard` — Role-adaptive views (Patient plain-language journal vs Reviewer triage-first dashboard).
  - `/patients` — Searchable/filterable pseudonymous subjects, protected-data list, wound history drawer.
  - `/assessment` — Stepper capture/upload with immediate `FileReader` preview, dimensions, `Remove / Replace`, 10 mm marker verification or uncalibrated opt-in.
  - `/review` — Dominant `ImageCanvas` with Original/Mask/Overlay, Zoom/Reset Zoom, Opacity, Split view, and overlay-review save gate.
  - `/follow-up` — Visit timeline + `CompareViewer` using Day 0 / Day 2 clinical demonstration photos.
  - `/analytics`, `/reports`, `/settings` — Scoped metrics, printable provenance report, live `/api/health` status.
