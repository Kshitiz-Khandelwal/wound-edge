# Dataset & Label Audit (`docs/audit/DATASET_AND_LABEL_AUDIT.md`)

- **Date:** 2026-12-11

| Dataset | Local Status | Records / Splits | Supported Task | Limitations | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SurgWound (`xuxuxuxuxu/SurgWound`)** | Downloaded & preprocessed (`cc-by-sa-4.0`) | `686` (`480` train / `69` val / `137` test); `Healed` vs `Not Healed` | Binary `Healing Status` classification | No patient IDs, no segmentation masks, public/online domain gap | `VERIFIED` |
| **Lower Limb V3 (`10.17632/hsj38fwnvr.3`)** | Not yet downloaded (`CC BY 4.0` verified via Mendeley API) | `2,686` wound + `2,757` healthy (external audit) | Wound vs Healthy + Binary segmentation (pending mask QA) | 139 duplicate groups, 322 size mismatches, threshold-127 JPG masks | `BLOCKED` |
| **CO2Wounds-V2 (`10.17632/s2w7rjwz49.2`)** | Not yet downloaded | `52` binary-compatible masks in local subset (external audit) | Binary segmentation (small subset) | Unresolved local subset provenance; only 3 test records | `BLOCKED` |
