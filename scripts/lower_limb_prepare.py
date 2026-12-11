"""Reproducible pairing, deduplication, mask audit, and 70/15/15 split manifest for Lower Limb V3 segmentation."""

from __future__ import annotations

import csv
import hashlib
import json
import random
from collections import Counter
from pathlib import Path

from PIL import Image


def main() -> None:
    repo_root = Path(__file__).resolve().parents[1]
    base_dir = repo_root / "datasets" / "lower_limb_v3"
    ext_dir = base_dir / "raw" / "extracted"
    manifest_dir = base_dir / "manifests"
    reports_dir = base_dir / "reports"
    manifest_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)

    wound_dir = ext_dir / "wound_main"
    mask_dir = ext_dir / "wound_mask"

    seen_sha: set[str] = set()
    dup_count = 0
    dim_mismatch_count = 0
    corrupt_count = 0
    records: list[dict] = []

    for img_path in sorted(wound_dir.glob("*")):
        if not img_path.is_file():
            continue
        suffix = img_path.stem.split("-")[-1]
        mask_path = mask_dir / f"wound_mask-{suffix}{img_path.suffix}"
        if not mask_path.exists():
            continue

        raw_bytes = img_path.read_bytes()
        sha = hashlib.sha256(raw_bytes).hexdigest()
        if sha in seen_sha:
            dup_count += 1
            continue
        seen_sha.add(sha)

        try:
            with Image.open(img_path) as im:
                iw, ih = im.size
            with Image.open(mask_path) as mk:
                mw, mh = mk.size
        except Exception:
            corrupt_count += 1
            continue

        if (iw, ih) != (mw, mh):
            dim_mismatch_count += 1

        records.append({
            "id": f"LL-{suffix}",
            "image_path": img_path.relative_to(repo_root).as_posix(),
            "mask_path": mask_path.relative_to(repo_root).as_posix(),
            "img_width": iw,
            "img_height": ih,
            "mask_width": mw,
            "mask_height": mh,
            "sha256": sha,
        })

    rng = random.Random(42)
    rng.shuffle(records)
    n = len(records)
    n_train = int(0.70 * n)
    n_val = int(0.15 * n)

    for i, r in enumerate(records):
        if i < n_train:
            r["split"] = "train"
        elif i < n_train + n_val:
            r["split"] = "val"
        else:
            r["split"] = "test"

    manifest_csv = manifest_dir / "lower_limb_seg_manifest.csv"
    fieldnames = ["id", "split", "image_path", "mask_path", "img_width", "img_height", "mask_width", "mask_height", "sha256"]
    with manifest_csv.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(records)

    split_counts = dict(Counter(r["split"] for r in records))
    audit = {
        "total_unique_pairs": n,
        "exact_duplicates_removed": dup_count,
        "dimension_mismatches": dim_mismatch_count,
        "corrupt_pairs": corrupt_count,
        "split_counts": split_counts,
        "mask_binarization_threshold": 127,
        "patient_ids_available": False,
    }
    (reports_dir / "data_audit_report.json").write_text(json.dumps(audit, indent=2), encoding="utf-8")
    print(json.dumps(audit, indent=2))


if __name__ == "__main__":
    main()
