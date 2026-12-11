# SurgWound Experiment Report (`docs/SURGWOUND_EXPERIMENT_REPORT.md`)

## 1. Experimental Setup (`scripts/train_surgwound.py`)
- **Task:** Binary `Healing Status` classification (`0 = Not Healed`, `1 = Healed`).
- **Model:** `ResNet-18` (`ResNet18_Weights.DEFAULT` ImageNet initialization, 2-class linear head).
- **Hardware:** Local CPU (`torch 2.14.0+cpu`), Seed `42`, `6` epochs, batch size `16`, `AdamW` (`lr=3e-4`, `weight_decay=1e-4`), inverse-frequency class-weighted `CrossEntropyLoss`, `224×224` input.
- **Training Duration:** `160.15 s`.
- **Checkpoint Selection:** Best validation macro F1 → **Epoch 4** (`val_loss=0.8898`, `val_acc=0.7391`, `val_macro_f1=0.7125`, `val_roc_auc=0.7654`).

## 2. Independent Test Set Results (`n = 137`)
| Model | Accuracy | Macro Precision | Macro Recall | Macro F1 | ROC-AUC |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Majority-Class Baseline (`Healed`) | `0.5985` | `0.2993` | `0.5000` | `0.3744` | `0.5000` |
| **ResNet-18 Candidate (Epoch 4)** | **`0.6277`** | **`0.6046`** | **`0.5873`** | **`0.5849`** | **`0.6632`** |

### Per-Class Test Metrics & Confusion Matrix
- **Confusion Matrix (`[[TN, FP], [FN, TP]]`):** `[[21, 34], [17, 65]]`
- **Not Healed (`n = 55`):** Precision `0.5526`, Recall `0.3818`, F1 `0.4516`
- **Healed (`n = 82`):** Precision `0.6566`, Recall `0.7927`, F1 `0.7182`

## 3. Honest Assessment
The ResNet-18 candidate outperforms the majority-class baseline on macro F1 (`0.5849` vs `0.3744`) and ROC-AUC (`0.6632`), but exhibits noticeable val-to-test generalization gap (`0.7125` → `0.5849` F1) and weak `Not Healed` recall (`0.3818`). Registered as **`candidate`** (not promoted for clinical use).
