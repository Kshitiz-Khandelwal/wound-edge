# Design System — Modern Clinical Field Journal (`docs/DESIGN_SYSTEM.md`)

## 1. Design Direction
WoundTrack Edge combines **editorial healthcare typography**, **warm field-journal paper surfaces**, **terracotta & olive clinical accents**, and **restrained scrapbook cues** (subtle paper grain, layered cards, numbered observation tags, and fine tape/bandage accents) without compromising legibility or clinical trust.

## 2. Color Tokens
| Token | Hex | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F6F2E9` | Primary warm paper canvas |
| `--bg-subtle` | `#EFE7DA` | Secondary paper / recessed zones |
| `--bg-surface` | `#FFFFFF` | Elevated cards & dialogs |
| `--ink-primary` | `#30241F` | Deep warm charcoal headings & body |
| `--ink-muted` | `#6B5B53` | Captions, metadata, helper text |
| `--accent-terracotta` | `#B85E46` | Primary CTA, active rail, brand mark |
| `--accent-terracotta-hover` | `#934632` | Hover / pressed state |
| `--accent-olive` | `#78836B` | Secondary sage/olive accent |
| `--status-verified` | `#2F7A61` | Verified calibration / reviewed |
| `--status-attention` | `#A66B16` | Needs review / watch |
| `--status-error` | `#B42318` | Errors & critical warnings |
| `--border-subtle` | `#DFD5C5` | Soft paper border |

## 3. Typography
- **Editorial Display (`font-editorial`):** `"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif` for landing-page hero and major section headings.
- **Interface Sans:** `Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (`16px` base, `>=14px` body).
- **Technical Telemetry:** `tabular-nums` monospace/sans for pixel areas, bounding boxes, timestamps, and confidence percentages.

## 4. Brand Mark
Two crossing bandages (`BandageMark` & `app/icon.svg`), rendered with distinct overlapping silhouettes and perforated gauze pads—legible at `16px` favicon, `28px` sidebar, and monochrome print.
