# WoundTrack Edge — Visual Asset Manifest

All external photographs are downloaded locally into `public/assets/` with verified open licenses from Wikimedia Commons. No external hotlinks are used, and no identifiable patient information is present.

| Filename | Category | Original Source URL | License | Dimensions | Intended Use | Asset Type |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `brand/bandages/adhesive-bandage.jpg` | Brand / Bandages | https://commons.wikimedia.org/wiki/File:Adhesive_bandage.jpg | CC BY 4.0 | 1200×1600 | Hero / Brand textile motif | Authentic photography (Category A) |
| `clinical/dressings/surgical-paper-tape.jpg` | Clinical / Dressings | https://commons.wikimedia.org/wiki/File:Adhesive_surgical_paper_tape.jpg | CC BY-SA 4.0 | 1200×1190 | Care & dressing workflow card | Authentic photography (Category A) |
| `clinical/dressings/medical-gauze.jpg` | Clinical / Dressings | https://commons.wikimedia.org/wiki/File:ThreeTypesOfGauze.JPG | CC BY-SA 4.0 | 1200×900 | Capture & dressing reference | Authentic photography (Category A) |
| `clinical/wound-photography/arm-abrasion-day0.jpg` | Clinical / Wounds | https://commons.wikimedia.org/wiki/File:Abrasion_wound_on_arm.jpg | CC BY-SA 3.0 | 1200×2134 | Hero / Showcase / Follow-up Day 0 demo | Authentic clinical photography (Category A) |
| `clinical/wound-photography/arm-abrasion-day2.jpg` | Clinical / Wounds | https://commons.wikimedia.org/wiki/File:Abrasion_wound_on_arm_after_2_days.jpg | CC BY-SA 3.0 | 1200×2134 | Follow-up Day 2 comparison demo | Authentic clinical photography (Category A) |
| `clinical/wound-photography/finger-abrasion.jpg` | Clinical / Wounds | https://commons.wikimedia.org/wiki/File:Finger_abrasion.jpg | Attribution | 1200×900 | Latest Analysis Showcase / Sample RGB | Authentic clinical photography (Category A) |
| `illustrations/healing-story/*` (inline SVG sequence) | Illustrations | Authored in-repo (`HealingStorySection.tsx`) | Project-owned | Vector | Scroll-driven healing story (explicitly illustrative, not an AI prediction) | Generated/Authored illustration (Category B) |
| `brand/logo/woundtrack-logo.svg` | Brand / Logo | Authored in-repo | Project-owned | Vector | Two-crossing-bandages brand mark & favicon | Brand vector (Category B) |

## Usage Restrictions
- **Category A (Authentic Clinical Photography):** Used for demonstration showcases and follow-up reference. Always labelled as demonstration samples when not uploaded by the user.
- **Category B (Illustrations):** Explicitly labelled as visual storytelling; never presented as real patient photographs or real model predictions.
- **Category C (Model Inference Outputs):** Produced dynamically by `POST /api/analyze` or clearly labelled demo fallback when backend is offline.
