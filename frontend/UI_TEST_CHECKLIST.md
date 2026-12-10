# UI_TEST_CHECKLIST.md

Manual & automated verification checklist for WoundTrack Edge frontend:

- [ ] **Camera permission denied (`/assessment`):** Switching to Webcam capture when permission is denied displays an accessible error alert with a one-click fallback to RGB file upload.
- [ ] **Upload / API failure (`/dashboard`, `/assessment`, `/settings`):** When FastAPI (`:8000`) is offline, `/dashboard` shows a labelled demo-data warning with `Retry API`, `/settings` shows `API offline` with timestamp and `Retry`, and `/assessment` falls back to clearly labelled demo prototype output.
- [ ] **Calibration failure / unverified marker (`/assessment`):** Attempting to analyze without verifying the 10 mm marker or checking "Continue uncalibrated" blocks analysis with an explicit action-required alert.
- [ ] **Uncalibrated continuation (`/assessment` -> `/review`):** Continuing without a marker displays `"Physical area unavailable"` and pixel area (`px²`) only—no `cm²` value is fabricated.
- [ ] **No history / empty state (`/dashboard`, `/patients`, `/analytics`):** Filtering to an empty cohort (e.g. `Live cohort (empty)` in `/analytics` or unmatched search in `/patients`) renders `EmptyState` rather than `0`s or broken layout.
- [ ] **Keyboard navigation:** All interactive controls (`SideNav`, `ImageCanvas` tabs, range sliders, `DataTable` rows, `Dialog` Escape-close, `MeasurementFact` help toggles) are reachable and operable via keyboard with visible `#B85C43` focus rings.
- [ ] **Responsive layouts:**
  - Desktop (`>=1280px`): `272px` sidebar, 12-column hero fits cleanly at `1280×800`, facts rail sits beside canvas.
  - Tablet (`768–1279px`): `76px` collapsed icon sidebar with tooltips, 2-column card flow.
  - Mobile (`<768px`): Drawer + bottom quick bar, single-column flow, Result Review facts move below canvas, tables scroll horizontally.
- [ ] **Contrast & semantic signals:** Body text `#241B18` on `#F8F5F0`/`#FFFFFF` meets WCAG AA; all `StatusBadge` and `CalibrationStatus` components pair icon + text label (never color alone).
- [ ] **200% zoom:** Base `16px`, `rem`-scaled layout, and `min-h-[44px]` targets prevent overlap or clipping at 200% browser zoom.
- [ ] **Reduced motion:** `@media (prefers-reduced-motion: reduce)` in `app/globals.css` disables nonessential transitions and chart draw animations.
