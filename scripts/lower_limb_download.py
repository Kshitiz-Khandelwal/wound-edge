"""Reproducible downloader for Lower Limb and Feet Wound Image Dataset V3 (CC BY 4.0)."""

from __future__ import annotations

import hashlib
import json
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

API_URL = "https://data.mendeley.com/public-api/datasets/hsj38fwnvr/files?folder_id=root&version=3"


def main() -> None:
    repo_root = Path(__file__).resolve().parents[1]
    raw_dir = repo_root / "datasets" / "lower_limb_v3" / "raw"
    reports_dir = repo_root / "datasets" / "lower_limb_v3" / "reports"
    raw_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)

    req = urllib.request.Request(API_URL, headers={"User-Agent": "WoundTrackEdge/1.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        files = json.loads(r.read().decode("utf-8"))

    finfo = files[0]
    fname = finfo["filename"]
    dl_url = finfo["content_details"]["download_url"]
    zip_path = raw_dir / fname

    if not zip_path.exists():
        print(f"Downloading {fname} ({finfo['size']} bytes)...")
        dl_req = urllib.request.Request(dl_url, headers={"User-Agent": "WoundTrackEdge/1.0"})
        with urllib.request.urlopen(dl_req, timeout=180) as resp:
            data = resp.read()
        zip_path.write_bytes(data)
    else:
        data = zip_path.read_bytes()
        print(f"Cached {fname} ({len(data)} bytes)")

    sha = hashlib.sha256(data).hexdigest()
    extract_dir = raw_dir / "extracted"
    if not extract_dir.exists():
        print("Extracting archive...")
        with zipfile.ZipFile(zip_path, "r") as z:
            z.extractall(extract_dir)

    prov = {
        "dataset": "Lower Limb and Feet Wound Image Dataset for Medical Analysis (V3)",
        "doi": "10.17632/hsj38fwnvr.3",
        "license": "CC BY 4.0",
        "filename": fname,
        "bytes": len(data),
        "sha256": sha,
        "downloaded_at": datetime.now(timezone.utc).isoformat(),
    }
    (reports_dir / "source_provenance.json").write_text(json.dumps(prov, indent=2), encoding="utf-8")
    print("Done! SHA-256:", sha)


if __name__ == "__main__":
    main()
