# SurgWound Model Card (`docs/SURGWOUND_MODEL_CARD.md`)

- **Model ID:** `surgwound-healing-resnet18-v1`
- **Promotion Status:** `candidate`
- **Task:** `surgwound_healing_status` (`Not Healed` vs `Healed`)
- **Architecture:** `torchvision` ResNet-18 (`224×224` RGB, ImageNet mean `[0.485, 0.456, 0.406]`, std `[0.229, 0.224, 0.225]`)
- **Checkpoint SHA-256:** `e8e0cd80439f4bf2200f5bb12294c14cb170c7d5ba719079bdc6de9e850f6490` (stored locally in `models/registry/surgwound-healing-resnet18-v1/checkpoint.pth`, gitignored)
- **Manifest:** `models/registry/surgwound-healing-resnet18-v1/manifest.json`
- **Endpoint:** `POST /api/surgwound/classify`
- **Limitations:** Trained on 480 public/online surgical wound images; no patient-ID grouping; `0.5849` test macro F1; not a segmentation model, not an infection classifier, and not clinically validated.
