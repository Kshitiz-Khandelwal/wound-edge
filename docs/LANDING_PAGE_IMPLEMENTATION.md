# Landing Page Implementation (`docs/LANDING_PAGE_IMPLEMENTATION.md`)

- **Route:** `/` (`frontend/app/page.tsx`)
- **Header:** Sticky `#F6F2E9/95` header with Two-Crossing-Bandages `BandageMark`, `WoundTrack Edge` wordmark, anchor links (`How It Works`, `Technology`, `Analysis`, `Validation`), and `Open Workspace` CTA (`/dashboard`).
- **Hero:** 12-column editorial layout headed *"Every wound has a story. Track every change."* paired with verified clinical photography (`arm-abrasion-day0.jpg`, `adhesive-bandage.jpg`), restrained tape accent, and interactive `ImageCanvas`.
- **How It Works:** 3-card grid (`Capture`, `Analyze`, `Review`) backed by local Wikimedia clinical dressing/wound photography.
- **Scroll-Driven Healing Story:** `components/landing/HealingStorySection.tsx` — sticky 5-stage (`0–20%` to `85–100%`) forearm & bandage SVG sequence with interactive stage buttons and `prefers-reduced-motion` fallback.
- **Latest Analysis Showcase & Validation:** Explains segmentation confidence, pixel vs calibrated `cm²` area, bounding box, inference latency, and prototype limitations.
