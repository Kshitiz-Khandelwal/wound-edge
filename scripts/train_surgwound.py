"""Reproducible training and evaluation script for SurgWound Healing Status."""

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
from torchvision import transforms

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai.models.surgwound_classifier import (  # noqa: E402
    SURGWOUND_CLASSES,
    build_surgwound_classifier,
)

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]


class SurgWoundDataset(Dataset):
    def __init__(self, rows: list[dict], transform: transforms.Compose) -> None:
        self.rows = rows
        self.transform = transform

    def __len__(self) -> int:
        return len(self.rows)

    def __getitem__(self, idx: int):
        r = self.rows[idx]
        img = Image.open(REPO_ROOT / r["processed_path"]).convert("RGB")
        return self.transform(img), int(r["label"])


def set_seed(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


def compute_binary_metrics(y_true: list[int], y_pred: list[int], y_prob_pos: list[float]) -> dict:
    yt = np.asarray(y_true, dtype=np.int64)
    yp = np.asarray(y_pred, dtype=np.int64)
    pr = np.asarray(y_prob_pos, dtype=np.float64)

    acc = float((yt == yp).mean())
    cm = [[int(((yt == r) & (yp == c)).sum()) for c in (0, 1)] for r in (0, 1)]

    per_class = {}
    f1s, precs, recs = [], [], []
    for cls_idx, cls_name in enumerate(SURGWOUND_CLASSES):
        tp = cm[cls_idx][cls_idx]
        fp = cm[1 - cls_idx][cls_idx]
        fn = cm[cls_idx][1 - cls_idx]
        support = int((yt == cls_idx).sum())
        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
        per_class[cls_name] = {
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1": round(f1, 4),
            "support": support,
        }
        precs.append(prec)
        recs.append(rec)
        f1s.append(f1)

    # Exact ROC-AUC via pairwise ranking
    pos_scores = pr[yt == 1]
    neg_scores = pr[yt == 0]
    if len(pos_scores) > 0 and len(neg_scores) > 0:
        wins = (pos_scores[:, None] > neg_scores[None, :]).sum()
        ties = (pos_scores[:, None] == neg_scores[None, :]).sum()
        roc_auc = float((wins + 0.5 * ties) / (len(pos_scores) * len(neg_scores)))
    else:
        roc_auc = None

    return {
        "accuracy": round(acc, 4),
        "macro_precision": round(float(np.mean(precs)), 4),
        "macro_recall": round(float(np.mean(recs)), 4),
        "macro_f1": round(float(np.mean(f1s)), 4),
        "roc_auc": round(roc_auc, 4) if roc_auc is not None else None,
        "confusion_matrix": cm,
        "per_class": per_class,
    }


def evaluate_model(model: nn.Module, loader: DataLoader, criterion: nn.Module, device: torch.device) -> tuple[float, dict]:
    model.eval()
    total_loss = 0.0
    y_true, y_pred, y_prob = [], [], []
    with torch.no_grad():
        for xb, yb in loader:
            xb, yb = xb.to(device), yb.to(device)
            logits = model(xb)
            loss = criterion(logits, yb)
            total_loss += float(loss.item()) * len(yb)
            probs = torch.softmax(logits, dim=1)
            preds = torch.argmax(probs, dim=1)
            y_true.extend(yb.cpu().tolist())
            y_pred.extend(preds.cpu().tolist())
            y_prob.extend(probs[:, 1].cpu().tolist())
    avg_loss = total_loss / max(1, len(y_true))
    return round(avg_loss, 4), compute_binary_metrics(y_true, y_pred, y_prob)


def main() -> None:
    seed = 42
    epochs = 6
    batch_size = 16
    lr = 3e-4
    input_size = 224
    set_seed(seed)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    manifest_csv = REPO_ROOT / "datasets" / "surgwound" / "manifests" / "surgwound_healing_manifest.csv"
    with manifest_csv.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    train_rows = [r for r in rows if r["split"] == "train"]
    val_rows = [r for r in rows if r["split"] == "val"]
    test_rows = [r for r in rows if r["split"] == "test"]

    train_tf = transforms.Compose([
        transforms.Resize((input_size, input_size)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.ColorJitter(brightness=0.1, contrast=0.1),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])
    eval_tf = transforms.Compose([
        transforms.Resize((input_size, input_size)),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])

    train_loader = DataLoader(SurgWoundDataset(train_rows, train_tf), batch_size=batch_size, shuffle=True)
    val_loader = DataLoader(SurgWoundDataset(val_rows, eval_tf), batch_size=batch_size, shuffle=False)
    test_loader = DataLoader(SurgWoundDataset(test_rows, eval_tf), batch_size=batch_size, shuffle=False)

    # Majority-class baseline on test set
    majority_cls = 1  # Healed
    majority_test_metrics = compute_binary_metrics(
        [int(r["label"]) for r in test_rows],
        [majority_cls] * len(test_rows),
        [1.0] * len(test_rows),
    )

    model, weights_init = build_surgwound_classifier(pretrained=True)
    model = model.to(device)

    # Inverse-frequency class weights for imbalance (198 vs 282)
    n0 = sum(1 for r in train_rows if int(r["label"]) == 0)
    n1 = sum(1 for r in train_rows if int(r["label"]) == 1)
    w_tensor = torch.tensor([len(train_rows) / (2.0 * n0), len(train_rows) / (2.0 * n1)], dtype=torch.float32, device=device)
    criterion = nn.CrossEntropyLoss(weight=w_tensor)
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)

    model_id = "surgwound-healing-resnet18-v1"
    reg_dir = REPO_ROOT / "models" / "registry" / model_id
    reg_dir.mkdir(parents=True, exist_ok=True)
    ckpt_path = reg_dir / "checkpoint.pth"

    best_val_f1 = -1.0
    best_epoch = 0
    history = []
    t_start = time.perf_counter()

    for epoch in range(1, epochs + 1):
        model.train()
        running_loss = 0.0
        for xb, yb in train_loader:
            xb, yb = xb.to(device), yb.to(device)
            optimizer.zero_grad()
            logits = model(xb)
            loss = criterion(logits, yb)
            loss.backward()
            optimizer.step()
            running_loss += float(loss.item()) * len(yb)

        train_loss = round(running_loss / max(1, len(train_rows)), 4)
        val_loss, val_metrics = evaluate_model(model, val_loader, criterion, device)
        history.append({
            "epoch": epoch,
            "train_loss": train_loss,
            "val_loss": val_loss,
            "val_accuracy": val_metrics["accuracy"],
            "val_macro_f1": val_metrics["macro_f1"],
        })
        print(f"Epoch {epoch}/{epochs} | train_loss={train_loss} | val_loss={val_loss} | val_acc={val_metrics['accuracy']} | val_f1={val_metrics['macro_f1']}")

        if val_metrics["macro_f1"] > best_val_f1:
            best_val_f1 = val_metrics["macro_f1"]
            best_epoch = epoch
            torch.save(model.state_dict(), ckpt_path)

    train_duration = round(time.perf_counter() - t_start, 2)

    # Load best checkpoint and evaluate ONCE on isolated test set
    model.load_state_dict(torch.load(ckpt_path, map_location=device, weights_only=True))
    _, best_val_metrics = evaluate_model(model, val_loader, criterion, device)
    _, test_metrics = evaluate_model(model, test_loader, criterion, device)

    ckpt_sha256 = hashlib.sha256(ckpt_path.read_bytes()).hexdigest()

    manifest = {
        "model_id": model_id,
        "task": "surgwound_healing_status",
        "architecture": "resnet18",
        "weights_init": weights_init,
        "promotion_status": "candidate",
        "checkpoint_path": "checkpoint.pth",
        "checkpoint_sha256": ckpt_sha256,
        "input_size": [input_size, input_size],
        "normalization": {"mean": IMAGENET_MEAN, "std": IMAGENET_STD},
        "label_mapping": {"0": "Not Healed", "1": "Healed"},
        "dataset": "xuxuxuxuxu/SurgWound (Healing Status)",
        "split_manifest": "datasets/surgwound/manifests/surgwound_healing_manifest.csv",
        "training_config": {"seed": seed, "epochs": epochs, "batch_size": batch_size, "lr": lr, "best_epoch": best_epoch},
        "device": str(device),
        "training_duration_sec": train_duration,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "validation_metrics": best_val_metrics,
        "test_metrics": test_metrics,
        "majority_baseline_test": majority_test_metrics,
        "limitations": [
            "Trained on SurgWound-Bench Healing Status images only (n=480 train, 69 val, 137 test).",
            "Dataset lacks patient IDs; image-level splits cannot guarantee zero patient overlap.",
            "Not a segmentation model, not an infection detector, and not clinically validated.",
        ],
    }

    (reg_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    report = {"history": history, "manifest": {k: v for k, v in manifest.items() if k != "checkpoint_sha256"}, "checkpoint_sha256": ckpt_sha256}
    (REPO_ROOT / "datasets" / "surgwound" / "reports" / "experiment_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print("TEST METRICS:", json.dumps(test_metrics, indent=2))


if __name__ == "__main__":
    main()
