"""Reproducible WoundUNet segmentation training and evaluation on Lower Limb V3."""

from __future__ import annotations

import csv
import hashlib
import json
import random
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from PIL import Image
from torch.utils.data import DataLoader, Dataset

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai.models.unet import WoundUNet  # noqa: E402


class LowerLimbSegDataset(Dataset):
    def __init__(self, rows: list[dict], size: int = 128, augment: bool = False) -> None:
        self.rows = rows
        self.size = size
        self.augment = augment

    def __len__(self) -> int:
        return len(self.rows)

    def __getitem__(self, idx: int):
        r = self.rows[idx]
        img = Image.open(REPO_ROOT / r["image_path"]).convert("RGB").resize((self.size, self.size), Image.Resampling.BILINEAR)
        mask = Image.open(REPO_ROOT / r["mask_path"]).convert("L").resize((self.size, self.size), Image.Resampling.NEAREST)

        if self.augment and random.random() < 0.5:
            img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            mask = mask.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

        img_t = torch.from_numpy(np.asarray(img, dtype=np.float32) / 255.0).permute(2, 0, 1)
        mask_arr = (np.asarray(mask, dtype=np.uint8) >= 127).astype(np.float32)
        mask_t = torch.from_numpy(mask_arr).unsqueeze(0)  # [1, H, W]
        return img_t, mask_t


def dice_bce_loss(logits: torch.Tensor, targets: torch.Tensor, bce: nn.Module) -> torch.Tensor:
    # Both logits and targets have shape [B, 1, H, W]
    bce_val = bce(logits, targets)
    probs = torch.sigmoid(logits).flatten(1)
    t_flat = targets.flatten(1)
    inter = (probs * t_flat).sum(dim=1)
    dice = (2.0 * inter + 1e-6) / (probs.sum(dim=1) + t_flat.sum(dim=1) + 1e-6)
    return 0.5 * bce_val + 0.5 * (1.0 - dice.mean())


def evaluate_seg(model: nn.Module, loader: DataLoader, device: torch.device, thresh: float = 0.5) -> dict:
    model.eval()
    dices, ious = [], []
    with torch.no_grad():
        for xb, yb in loader:
            xb, yb = xb.to(device), yb.to(device)
            probs = torch.sigmoid(model(xb))
            preds = (probs >= thresh).float()
            for p, t in zip(preds, yb):
                p_f = p.flatten()
                t_f = t.flatten()
                inter = float((p_f * t_f).sum().item())
                p_sum = float(p_f.sum().item())
                t_sum = float(t_f.sum().item())
                union = p_sum + t_sum - inter
                dice = (2.0 * inter + 1e-6) / (p_sum + t_sum + 1e-6)
                iou = (inter + 1e-6) / (union + 1e-6)
                dices.append(dice)
                ious.append(iou)
    return {
        "records": len(dices),
        "mean_dice": round(float(np.mean(dices)), 4),
        "mean_iou": round(float(np.mean(ious)), 4),
    }


def main() -> None:
    seed = 42
    epochs = 4
    batch_size = 16
    lr = 1e-3
    input_size = 128
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    manifest_csv = REPO_ROOT / "datasets" / "lower_limb_v3" / "manifests" / "lower_limb_seg_manifest.csv"
    with manifest_csv.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    train_rows = [r for r in rows if r["split"] == "train"]
    val_rows = [r for r in rows if r["split"] == "val"]
    test_rows = [r for r in rows if r["split"] == "test"]

    train_loader = DataLoader(LowerLimbSegDataset(train_rows, input_size, augment=True), batch_size=batch_size, shuffle=True)
    val_loader = DataLoader(LowerLimbSegDataset(val_rows, input_size, augment=False), batch_size=batch_size, shuffle=False)
    test_loader = DataLoader(LowerLimbSegDataset(test_rows, input_size, augment=False), batch_size=batch_size, shuffle=False)

    model = WoundUNet(in_channels=3, out_channels=1, base_channels=8).to(device)
    bce = nn.BCEWithLogitsLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)

    reg_dir = REPO_ROOT / "models" / "registry" / "lower-limb-unet-v1"
    reg_dir.mkdir(parents=True, exist_ok=True)
    ckpt_path = reg_dir / "checkpoint.pth"

    best_val_dice = -1.0
    best_epoch = 0
    history = []
    t0 = time.perf_counter()

    for epoch in range(1, epochs + 1):
        model.train()
        running_loss = 0.0
        for xb, yb in train_loader:
            xb, yb = xb.to(device), yb.to(device)
            optimizer.zero_grad()
            logits = model(xb)
            loss = dice_bce_loss(logits, yb, bce)
            loss.backward()
            optimizer.step()
            running_loss += float(loss.item()) * len(yb)

        train_loss = round(running_loss / max(1, len(train_rows)), 4)
        val_metrics = evaluate_seg(model, val_loader, device)
        history.append({"epoch": epoch, "train_loss": train_loss, **val_metrics})
        print(f"Epoch {epoch}/{epochs} | train_loss={train_loss} | val_dice={val_metrics['mean_dice']} | val_iou={val_metrics['mean_iou']}")

        if val_metrics["mean_dice"] > best_val_dice:
            best_val_dice = val_metrics["mean_dice"]
            best_epoch = epoch
            torch.save(model.state_dict(), ckpt_path)

    duration = round(time.perf_counter() - t0, 2)
    model.load_state_dict(torch.load(ckpt_path, map_location=device, weights_only=True))
    test_metrics = evaluate_seg(model, test_loader, device)
    ckpt_sha = hashlib.sha256(ckpt_path.read_bytes()).hexdigest()

    # Register in models/registry/manifest.json for live inference
    registry_manifest = {
        "available": True,
        "segmenter": {
            "model_id": "lower-limb-unet-v1",
            "version": "WoundUNet-base8-v1",
            "architecture": "WoundUNet",
            "base_channels": 8,
            "input_size": [input_size, input_size],
            "threshold": 0.5,
            "checkpoint_path": "lower-limb-unet-v1/checkpoint.pth",
            "checkpoint_sha256": ckpt_sha,
            "dataset": "Lower Limb V3 (10.17632/hsj38fwnvr.3)",
            "best_epoch": best_epoch,
            "device": str(device),
            "training_duration_sec": duration,
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "test_metrics": test_metrics,
        },
    }
    (REPO_ROOT / "models" / "registry" / "manifest.json").write_text(
        json.dumps(registry_manifest, indent=2), encoding="utf-8"
    )
    (REPO_ROOT / "datasets" / "lower_limb_v3" / "reports" / "experiment_report.json").write_text(
        json.dumps({"history": history, "registry": registry_manifest}, indent=2), encoding="utf-8"
    )
    print("TEST METRICS:", json.dumps(test_metrics, indent=2))


if __name__ == "__main__":
    main()
