#!/usr/bin/env python3
"""Download the FLEURS Malay (ms_my) test split parquet into a local cache (NOT into the repo).

google/fleurs is CC-BY-4.0 (attribution required: Conneau et al., 2022, "FLEURS").
The file is ~520 MB; it is cached outside the repository and is git-ignored if placed under ai/data.
"""

from __future__ import annotations

import argparse
import urllib.request
from pathlib import Path

URL = "https://huggingface.co/datasets/google/fleurs/resolve/refs%2Fconvert%2Fparquet/ms_my/test/0000.parquet"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dest", type=Path, default=Path.home() / ".cache" / "lml-ai" / "data" / "fleurs_ms_my_test.parquet")
    args = ap.parse_args()
    args.dest.parent.mkdir(parents=True, exist_ok=True)
    if args.dest.exists() and args.dest.stat().st_size > 1_000_000:
        print(f"already cached: {args.dest}")
        return
    print(f"downloading -> {args.dest}")
    urllib.request.urlretrieve(URL, args.dest)  # noqa: S310 - fixed https URL
    print("done", args.dest.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
