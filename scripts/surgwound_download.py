"""Reproducible downloader for the official xuxuxuxuxu/SurgWound dataset (CC BY-SA 4.0)."""

from __future__ import annotations

import hashlib
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

BASE_URL = "https://huggingface.co/datasets/xuxuxuxuxu/SurgWound/resolve/main"
FILES = [
    "README.md",
    "train_question.json",
    "val_question.json",
    "test_question.json",
]


def main() -> None:
    repo_root = Path(__file__).resolve().parents[1]
    raw_dir = repo_root / "datasets" / "surgwound" / "raw"
    raw_dir.mkdir(parents=True, exist_ok=True)

    meta = {
        "dataset": "xuxuxuxuxu/SurgWound",
        "source_url": "https://huggingface.co/datasets/xuxuxuxuxu/SurgWound",
        "license": "cc-by-sa-4.0",
        "downloaded_at": datetime.now(timezone.utc).isoformat(),
        "files": [],
    }

    for fname in FILES:
        dest = raw_dir / fname
        url = f"{BASE_URL}/{fname}"
        if not dest.exists():
            print(f"Downloading {fname}...")
            req = urllib.request.Request(url, headers={"User-Agent": "WoundTrackEdge/1.0"})
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = resp.read()
            dest.write_bytes(data)
        else:
            data = dest.read_bytes()
            print(f"Cached {fname} ({len(data)} bytes)")

        sha = hashlib.sha256(data).hexdigest()
        meta["files"].append({"filename": fname, "bytes": len(data), "sha256": sha})

    reports_dir = repo_root / "datasets" / "surgwound" / "reports"
    reports_dir.mkdir(parents=True, exist_ok=True)
    (reports_dir / "source_provenance.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print("Saved source_provenance.json")


if __name__ == "__main__":
    main()
