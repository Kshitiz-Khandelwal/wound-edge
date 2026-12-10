# Implementation Changelog (`docs/IMPLEMENTATION_CHANGELOG.md`)

- **Phase 0:** Created `docs/REDESIGN_AUDIT.md` auditing existing Next.js 16 frontend, FastAPI backend, and installed skills.
- **Phase 1:** Acquired 6 license-verified clinical wound, dressing, and bandage photographs from Wikimedia Commons into `frontend/public/assets/` and documented them in `frontend/public/assets/ASSET_MANIFEST.md` and `docs/ASSET_MANIFEST.md`.
- **Phase 2:** Updated `app/globals.css` with "Modern Clinical Field Journal" palette (`#F6F2E9`, `#EFE7DA`, `#30241F`, `#B85E46`, `#78836B`), editorial serif typography, and authored the Two-Crossing-Bandages logo (`BandageMark` + `app/icon.svg`).
- **Phase 3:** Implemented redesigned Landing Page (`app/page.tsx`) and Scroll-Driven Healing Story (`components/landing/HealingStorySection.tsx`).
- **Phase 4–8:** Added `lib/role-context.tsx` (Demo Role Switcher), collapsible `AppShell`, Patient vs Doctor dashboard views (`app/dashboard/page.tsx`), real uploaded image preview & dimensions (`app/assessment/page.tsx`), zoom/opacity/split-capable `ImageCanvas` (`components/wound/ImageCanvas.tsx`), and verified clinical photo comparison (`components/wound/WoundWidgets.tsx`).
- **Phase 9:** Verified with `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
