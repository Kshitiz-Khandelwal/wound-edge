# Dataset Provenance & Quality Audit (`docs/DATASET_AUDIT.md`)

> **Phase 0 Read-Only Forensic Audit** — Raw datasets are excluded from Git and absent from `WoundTrack_Edge_AI/datasets/` (`VERIFIED`). Dataset details below are from the verified 08 Dec 2026 reference audit (`EXTERNAL`).

## 1. Local Primary Repository State (`VERIFIED`)
- `datasets/raw/.gitkeep` and `datasets/annotations/.gitkeep` only. No raw images, masks, or split CSVs exist in `WoundTrack_Edge_AI`.

---

## 2. Reference Datasets & Provenance (`EXTERNAL`)

| Dataset | Source / DOI | Reported Local Counts | Tasks Supported | Known Quality / Provenance Issues |
| :--- | :--- | :--- | :--- | :--- |
| **Lower Limb and Feet Wound Image Dataset V3** | Mendeley Data `10.17632/hsj38fwnvr.3` (Data in Brief 2026) | 2,686 wound images, 2,686 masks, 2,757 healthy images (2,508 unique after exact SHA-256 dedup) | Binary Wound vs Healthy classification; Binary segmentation (with mask QA) | 139 exact duplicate groups (178 extra copies); 322 masks are `224×224` vs `331×331` photos; grayscale JPG masks binarized at threshold `127` without source-certified binary ground truth; adapter expects `Nomal/` typo; **no patient IDs** (leakage cannot be ruled out); check V3 license terms. |
| **CO2Wounds (local subset)** | Official CO2Wounds-V2: `10.17632/s2w7rjwz49.2` (CC BY-NC 3.0) | 164 image/mask pairs (`52` binary-compatible masks; `112` multiclass excluded) | Binary segmentation (52 masks only) | Official CO2Wounds-V2 has 764 images (`imgs/`, `masks/`, `annotations/`); local adapter expects `JPEGImages/`, `Mask/`, `labels/` and 164 pairs—provenance/subset mapping unresolved; only **3** test records (statistically unstable). |
| **SurgWound / SurgWound-Bench** | npj Digital Medicine 2026 (`10.1038/s41746-026-02791-3`); HuggingFace `xuxuxuxuxu/SurgWound` | 686 extracted `Healing Status` records (`480/103/103`) | Separate surgical attribute classification only | **No segmentation masks**; **no patient/wound/time IDs**; includes public/social-media imagery (domain gap); extracts only 1 of 8 benchmark attributes. |

---

## 3. Longitudinal & Measurement Limitations (`VERIFIED` / `EXTERNAL`)
- **No Longitudinal Dataset:** None of the three datasets contain repeat observations of the same wound over time. Longitudinal tracking must be database-driven from prospective app captures—never claimed as an AI-trained trajectory model.
- **No Physical Scale:** None of the datasets provide standardized fiducial markers for `cm²` conversion; physical area requires explicit capture calibration.
