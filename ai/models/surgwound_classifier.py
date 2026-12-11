"""SurgWound Healing Status binary classifier (Not Healed=0, Healed=1)."""

from __future__ import annotations

import torch.nn as nn
from torchvision.models import ResNet18_Weights, resnet18

SURGWOUND_CLASSES = ("Not Healed", "Healed")


def build_surgwound_classifier(pretrained: bool = True) -> tuple[nn.Module, str]:
    weights_used = "scratch"
    if pretrained:
        try:
            model = resnet18(weights=ResNet18_Weights.DEFAULT)
            weights_used = "imagenet_default"
        except Exception:
            model = resnet18(weights=None)
    else:
        model = resnet18(weights=None)
    model.fc = nn.Linear(model.fc.in_features, len(SURGWOUND_CLASSES))
    return model, weights_used
