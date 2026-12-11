# ML Research & Inference Audit (`docs/ML_RESEARCH_AUDIT.md`)

> **Phase 0 Read-Only Forensic Audit** — Grounded in local workspace inspection + verified reference audit (`Maheshkashyap-ux/Miniproject`, commit `07abcf413a7f946fd26be744a582c785a122b62e`).

## 1. Local Environment & Checkpoints (`VERIFIED`)
- **Python / Libraries:** Python `3.14.5`, `torch 2.14.0+cpu`, `torchvision 0.29.0+cpu`, `cv2 5.0.0`, `PIL 12.2.0`, `numpy 2.4.6`.
- **GPU Availability:** `CUDA available: False` (CPU-only local Windows 11 host).
- **Checkpoints in Primary Repo:** `models/segmentation/.gitkeep` and `models/fusion/.gitkeep` only — **zero trained weights exist in `WoundTrack_Edge_AI`**.
- **AI Code in Primary Repo:** `ai/README.md` only (2 lines of planned modules; no model/inference Python code).

---

## 2. Reference Models & Experiments (`EXTERNAL`)

### 2.1 Classification: ResNet-18 (`src/classification/wound_classifier.py`)
- **Architecture:** `torchvision` ResNet-18 with final `fc` replaced by a 2-output linear layer (`Healthy`, `Wound`).
- **Reported Run:** 1 CPU epoch, no ImageNet pretrained weights, `224×224` input, evaluated on 852 Lower Limb V3 test records (`475 Healthy`, `377 Wound`).
- **Reported Metrics:** Accuracy `98.7089%`, Macro F1 `98.6905%`, ROC-AUC `0.997292`, Confusion Matrix `[[471, 4], [7, 370]]`.
- **Critical Limitations:**
  - Single-dataset binary task only (`Lower Limb V3` Wound vs Healthy). Does **not** classify wound subtypes, infection, or healing.
  - No patient-level IDs in dataset; patient-level leakage cannot be ruled out.
  - Checkpoints are excluded from Git (`BLOCKED` from independent execution here).

### 2.2 Segmentation: Custom U-Net (`src/segmentation/unet.py`, `model_factory.py`)
- **Architecture:** Encoder-decoder U-Net (`base_channels=8` default), `3×3` Conv+BN+ReLU, max-pool, transposed-conv upsampling, skip connections, `1×1` single-channel logit output.
- **Loss:** Dice + BCE-with-logits.
- **Reported Metrics:**
  - Original 128px baseline (366 test records): Per-record Dice `0.409050`, IoU `0.285448`.
  - Stage 9 CPU continuation (+5 epochs, 366 test records: 363 Lower Limb + 3 CO2Wounds): Per-record Dice `0.490364`, IoU `0.353658` (`0.490897` on Lower Limb; `0.425919` on 3 CO2Wounds records).
- **Critical Limitations:** Far below 0.90 target; 128px resolution; threshold-derived JPG masks (`127`); 322 dimension mismatches in Lower Limb; CO2Wounds test set has only 3 samples.

### 2.3 Stage 10 Colab Notebook (`notebooks/stage10_colab_segmentation_training.ipynb`)
- **Status:** `PROPOSED` / **NOT COMPLETED**. No executed GPU run or Stage 10 checkpoint exists in the latest report.
- **Verified Code Defects (from reference audit):**
  1. `DiceBCELoss` shape mismatch: BCE called with 4D logits `[B,1,H,W]` and flattened targets `[B, H*W]` (fails for `batch_size > 1`).
  2. Drive paths (`/content/drive/MyDrive/WoundTrack-Edge/data/raw`) do not match laptop-only data.
  3. Normalization mismatch: loader divides by `/255` only, whereas `smp` ResNet-34 U-Net ImageNet encoder expects ImageNet mean/std.
  4. Checkpoint selection uses `sorted(...)[-1]` (lexicographic last path) instead of max validation Dice.
  5. Markdown claims CUDA-gated, but code allows silent CPU fallback.

---

## 3. Reproducibility Verdict
- **Independently Reproducible Today:** None of the reported metrics can be re-run in this workspace because raw datasets and `.pth` checkpoints are excluded from Git (`BLOCKED`).
- **Required Before Training:** Fix `DiceBCELoss` shape bug, add batch-size-2 loss unit test, audit masks/mismatches, align preprocessing, and verify GPU runtime.
