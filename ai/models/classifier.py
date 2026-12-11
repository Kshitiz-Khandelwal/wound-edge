"""ResNet-18 binary classifier (Healthy vs Wound) baseline."""

from __future__ import annotations

import torch.nn as nn
from torchvision.models import resnet18


def build_wound_classifier(num_classes: int = 2) -> nn.Module:
    model = resnet18(weights=None)
    model.fc = nn.Linear(model.fc.in_features, num_classes)
    return model
