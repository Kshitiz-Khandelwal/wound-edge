# Animation Specification (`docs/ANIMATION_SPECIFICATION.md`)

- **Motion Principles:** Purposeful state transitions only (`180ms cubic-bezier(0.23, 1, 0.32, 1)`), zero looping decorative animations, zero layout-shifting motion.
- **Scroll-Driven Healing Story (`HealingStorySection.tsx`):**
  - Pinned sticky stage (`lg:sticky lg:top-20`) tracking scroll progress `0..1` across 5 stages (`0–20%`, `20–40%`, `40–65%`, `65–85%`, `85–100%`).
  - Smoothly interpolates wound contour scale/opacity and bandage entry (`translateY` + `opacity`).
  - Keyboard & `prefers-reduced-motion` fallback: scroll listener is skipped under `prefers-reduced-motion: reduce`, and users can click any of the 5 stage cards directly.
- **Chart & Canvas Transitions:**
  - `AreaChart`: `240ms` stroke-dashoffset line draw on initial mount.
  - `ImageCanvas`: `180ms` opacity crossfade between `Original`, `Mask`, and `Overlay`, plus smooth `scale(zoom)` transform.
