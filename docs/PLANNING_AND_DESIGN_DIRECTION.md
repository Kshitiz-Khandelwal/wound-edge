# Planning & Design Direction (`docs/PLANNING_AND_DESIGN_DIRECTION.md`)

> Consolidated from the initial unslop audit and design-direction phase for **WoundTrack Edge**.

## 1. Unslop Audit Summary
- **Problem in early mockups:** Torn-paper edges on every card, masking-tape stickers, floating cartoon bandages, overloaded dashboard widgets, and missing **Overlay** view alongside Original + Mask.
- **Solution ("Modern Clinical Field Journal"):** Preserve the warm paper (`#F6F2E9`), terracotta (`#B85E46`), and olive (`#78836B`) bandage-inspired palette while enforcing crisp `1px solid #DFD5C5` hairline borders, editorial serif + sans typography, `tabular-nums` telemetry, and one cohesive **Two-Crossing-Bandages** mark.

## 2. Safety & Measurement Rules
1. Always display *"Research prototype — not clinically validated."*
2. Label model certainty as **Segmentation confidence (%)**, never as a clinical diagnosis.
3. Display physical `cm²` **only** when a 10 mm calibration marker is verified; otherwise display pixel area (`px²`) and `"Physical area unavailable"`.
4. Separate **Doctor / Reviewer** and **Patient / User** views with explicit demo-role labelling.
