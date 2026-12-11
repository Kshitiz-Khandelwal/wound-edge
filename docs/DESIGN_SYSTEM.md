# Design System — Modern Clinical Field Journal (`DESIGN_SYSTEM.md`)

**Owner:** System A  
**Status:** `VERIFIED` (Existing Tokens) + `PROPOSED` (Refinements; Final Landing Art Direction Deferred)

---

## 1. Color Tokens (`frontend/app/globals.css`)
- **Surfaces:** Canvas `#F6F2E9` (`--bg-canvas`, subtle `.bg-linen` grain), Card `#FFFFFF` (`--bg-surface`), Subtle `#EFE7DA` (`--bg-subtle`).
- **Ink:** Primary `#30241F` (`--ink-primary`), Muted `#6B5B53` (`--ink-muted`).
- **Accents:** Terracotta `#B85E46` (`--accent-terracotta`, hover `#934632`, soft `#F5E6E1`), Olive/Sage `#78836B` (`--accent-olive`, soft `#ECF0E8`).
- **Semantic Statuses (Always paired with icon + text label):**
  - Verified / Reviewed: `#2F7A61` on `#EAF4EF`
  - Attention / Pending: `#A66B16` on `#FDF3E7`
  - Error / Flagged: `#B42318` on `#FEECEB`
- **Consolidation Rule:** Replace ad-hoc hexes (`#241B18`, `#6E625B`, `#E6DED5`, `#B85C43`) across pages with CSS variables from `globals.css`.

## 2. Typography & Motion
- **Headings:** `.font-editorial` (`Iowan Old Style`, `Palatino Linotype`, `Book Antiqua`, Georgia, serif).
- **Body & Telemetry:** `Inter, system-ui, sans-serif` with `.tabular-nums` for all measurements, dates, and counts.
- **Motion:** `180ms cubic-bezier(0.23, 1, 0.32, 1)` (`--ease-out`); mandatory `@media (prefers-reduced-motion: reduce)` override.

## 3. Honesty & Visual Restraint Rules
- No generic purple/blue AI gradients, no glowing borders, no fake clinical imagery.
- Final landing-page hero composition and illustration set remain **deferred** until the user supplies visual reference screenshots.
