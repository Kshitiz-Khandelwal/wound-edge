# SurgWound Dataset Card (`docs/SURGWOUND_DATASET_CARD.md`)

- **Source & Version:** `xuxuxuxuxu/SurgWound` (Hugging Face, associated with *SurgWound-Bench*, npj Digital Medicine 2026, DOI `10.1038/s41746-026-02791-3`).
- **Source URL:** https://huggingface.co/datasets/xuxuxuxuxu/SurgWound (accessed 2026-12-11).
- **License:** Creative Commons Attribution-ShareAlike 4.0 International (`cc-by-sa-4.0`).
- **Extracted Subset:** `field == "Healing Status"` across `train_question.json` (`480`), `val_question.json` (`69`), `test_question.json` (`137`) → **686** valid RGB image records.
- **Label Definitions:**
  - `0`: `Not Healed` (`198` train, `27` val, `55` test — 280 total)
  - `1`: `Healed` (`282` train, `42` val, `82` test — 406 total)
- **Known Limitations:**
  - No patient IDs, wound IDs, or visit dates exist; splits are image-level from the official benchmark.
  - No pixel segmentation masks exist.
  - Images include public/online surgical wound photography (domain gap relative to standardized clinical capture).
- **Preprocessing (`scripts/surgwound_prepare.py`):** Base64 decode → EXIF orientation correction → RGB PNG export → SHA-256 & 8×8 `ahash` deduplication check.
- **Intended Research Use:** Binary surgical-wound `Healing Status` attribute classification baseline (`POST /api/surgwound/classify`).
- **Prohibited / Unsupported Interpretations:** Not a wound segmentation model, not an infection detector, not a longitudinal healing predictor, and not clinically validated.
