# SurgWound Data Audit (`docs/SURGWOUND_DATA_AUDIT.md`)

## 1. Local Archive Check
- Inspected `C:\Users\Admin\Desktop\Wound Edge\files (1).zip` (`345,680` bytes, 3 entries: `woundtrack_preprototype.zip`, `scenarios.png`, `WoundTrack_README.md`) — contained **no** SurgWound dataset or checkpoints.
- Acquired official source directly from `https://huggingface.co/datasets/xuxuxuxuxu/SurgWound` (`cc-by-sa-4.0`) via `scripts/surgwound_download.py`.

## 2. Verified Record & Image Inventory (`scripts/surgwound_prepare.py`)
- **Total `Healing Status` Records:** `686` (`train`: `480`, `val`: `69`, `test`: `137`).
- **Excluded / Corrupt Records:** `0` (all 686 base64 images decoded cleanly to valid RGB).
- **Cross-Split Exact SHA-256 Duplicates:** `0`.
- **Cross-Split `image_name` Collisions:** `0`.
- **Near-Duplicate `ahash` Groups:** `1`.
- **Class Distribution:**
  - `train`: `Healed` 282 (58.8%), `Not Healed` 198 (41.2%)
  - `val`: `Healed` 42 (60.9%), `Not Healed` 27 (39.1%)
  - `test`: `Healed` 82 (59.9%), `Not Healed` 55 (40.1%)
- **Artifacts Generated:**
  - `datasets/surgwound/manifests/surgwound_healing_manifest.csv`
  - `datasets/surgwound/manifests/split_summary.json`
  - `datasets/surgwound/reports/source_provenance.json`
  - `datasets/surgwound/reports/data_audit_report.json`
