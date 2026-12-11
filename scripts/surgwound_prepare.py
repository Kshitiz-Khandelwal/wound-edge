"""Reproducible preprocessing, validation, deduplication, and manifest builder for SurgWound Healing Status."""

from __future__ import annotations

import base64
import csv
import hashlib
import io
import json
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

LABEL_MAP = {"Not Healed": 0, "Healed": 1}


def compute_ahash(img: Image.Image, size: int = 8) -> str:
    gray = img.convert("L").resize((size, size), Image.Resampling.BILINEAR)
    arr = np.asarray(gray, dtype=np.float32)
    mean = arr.mean()
    bits = "".join("1" if v >= mean else "0" for v in arr.flatten())
    return f"{int(bits, 2):016x}"


def main() -> None:
    repo_root = Path(__file__).resolve().parents[1]
    base_dir = repo_root / "datasets" / "surgwound"
    raw_dir = base_dir / "raw"
    proc_img_dir = base_dir / "processed" / "images"
    manifest_dir = base_dir / "manifests"
    reports_dir = base_dir / "reports"
    for d in (proc_img_dir, manifest_dir, reports_dir):
        d.mkdir(parents=True, exist_ok=True)

    splits = [("train", "train_question.json"), ("val", "val_question.json"), ("test", "test_question.json")]

    records: list[dict] = []
    exclusions: list[dict] = []
    seen_sha_by_split: dict[str, set[str]] = defaultdict(set)
    sha_to_splits: dict[str, set[str]] = defaultdict(set)
    name_to_splits: dict[str, set[str]] = defaultdict(set)

    for split_name, fname in splits:
        split_img_dir = proc_img_dir / split_name
        split_img_dir.mkdir(parents=True, exist_ok=True)
        rows = json.loads((raw_dir / fname).read_text(encoding="utf-8"))
        for r in rows:
            if r.get("field") != "Healing Status":
                continue
            rec_id = str(r.get("id", ""))
            img_name = str(r.get("image_name", ""))
            raw_label = str(r.get("answer", "")).strip()
            if raw_label not in LABEL_MAP:
                exclusions.append({"id": rec_id, "split": split_name, "reason": f"invalid_label:{raw_label}"})
                continue

            b64_str = r.get("image", "")
            try:
                raw_bytes = base64.b64decode(b64_str)
                img = Image.open(io.BytesIO(raw_bytes))
                img = ImageOps.exif_transpose(img).convert("RGB")
                w, h = img.size
            except Exception as exc:
                exclusions.append({"id": rec_id, "split": split_name, "reason": f"corrupt_image:{exc}"})
                continue

            sha = hashlib.sha256(raw_bytes).hexdigest()
            ahash = compute_ahash(img)
            sha_to_splits[sha].add(split_name)
            name_to_splits[img_name].add(split_name)

            # Exclude within-split exact duplicates
            if sha in seen_sha_by_split[split_name]:
                exclusions.append({"id": rec_id, "split": split_name, "reason": "within_split_exact_duplicate"})
                continue
            seen_sha_by_split[split_name].add(sha)

            out_rel = f"datasets/surgwound/processed/images/{split_name}/{Path(img_name).stem}.png"
            out_path = repo_root / out_rel
            img.save(out_path, format="PNG")

            records.append(
                {
                    "id": rec_id,
                    "image_name": img_name,
                    "split": split_name,
                    "raw_label": raw_label,
                    "label": LABEL_MAP[raw_label],
                    "width": w,
                    "height": h,
                    "sha256": sha,
                    "ahash": ahash,
                    "processed_path": out_rel,
                }
            )

    # Check cross-split exact SHA-256 leakage
    cross_split_shas = {s for s, sp in sha_to_splits.items() if len(sp) > 1}
    cross_split_names = {n for n, sp in name_to_splits.items() if len(sp) > 1}

    # Filter out any val/test record whose sha256 appears in train to enforce zero exact-duplicate leakage
    train_shas = {r["sha256"] for r in records if r["split"] == "train"}
    final_records: list[dict] = []
    for r in records:
        if r["split"] in ("val", "test") and r["sha256"] in train_shas:
            exclusions.append({"id": r["id"], "split": r["split"], "reason": "cross_split_exact_duplicate_with_train"})
            continue
        final_records.append(r)

    manifest_csv = manifest_dir / "surgwound_healing_manifest.csv"
    fieldnames = ["id", "image_name", "split", "raw_label", "label", "width", "height", "sha256", "ahash", "processed_path"]
    with manifest_csv.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(final_records)

    split_counts = defaultdict(Counter)
    for r in final_records:
        split_counts[r["split"]][r["raw_label"]] += 1

    ahash_groups = defaultdict(list)
    for r in final_records:
        ahash_groups[r["ahash"]].append((r["split"], r["image_name"]))
    near_dup_groups = {k: v for k, v in ahash_groups.items() if len(v) > 1}

    audit = {
        "total_valid_records": len(final_records),
        "excluded_count": len(exclusions),
        "exclusions": exclusions,
        "split_class_counts": {k: dict(v) for k, v in split_counts.items()},
        "cross_split_exact_sha256_count": len(cross_split_shas),
        "cross_split_image_name_count": len(cross_split_names),
        "near_duplicate_ahash_groups": len(near_dup_groups),
        "label_map": LABEL_MAP,
        "patient_ids_available": False,
        "segmentation_masks_available": False,
    }

    (manifest_dir / "split_summary.json").write_text(json.dumps(audit["split_class_counts"], indent=2), encoding="utf-8")
    (reports_dir / "data_audit_report.json").write_text(json.dumps(audit, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in audit.items() if k != "exclusions"}, indent=2))


if __name__ == "__main__":
    main()
