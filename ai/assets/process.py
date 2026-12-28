"""Mobile image asset processor: resize, convert to WebP under a KB budget, emit provenance manifest.

Works on CPU (no GPU needed) and is used by notebook 06 and future asset pipelines.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

SUPPORTED_EXTS = {".png", ".jpg", ".jpeg", ".webp"}


def optimize_to_webp(src: Path, dest: Path, max_side: int = 512, budget_kb: int = 40) -> dict:
    from PIL import Image

    dest.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as img:
        img = img.convert("RGBA" if img.mode in ("RGBA", "LA") else "RGB")
        img.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        chosen_q = 82
        for q in (82, 74, 66, 58, 50, 42):
            img.save(dest, format="WEBP", quality=q, method=6)
            chosen_q = q
            if dest.stat().st_size <= budget_kb * 1024:
                break
        size_bytes = dest.stat().st_size
        return {
            "slug": src.stem,
            "file": dest.name,
            "width": img.width,
            "height": img.height,
            "quality": chosen_q,
            "size_kb": round(size_bytes / 1024, 1),
            "within_budget": size_bytes <= budget_kb * 1024,
        }


def process_directory(
    raw_dir: Path,
    out_dir: Path,
    max_side: int = 512,
    budget_kb: int = 40,
    provenance: dict | None = None,
) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    assets = []
    if raw_dir.exists():
        for src in sorted(raw_dir.iterdir()):
            if src.is_file() and src.suffix.lower() in SUPPORTED_EXTS:
                assets.append(optimize_to_webp(src, out_dir / f"{src.stem}.webp", max_side=max_side, budget_kb=budget_kb))

    manifest = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "max_side": max_side,
        "budget_kb": budget_kb,
        "provenance": provenance or {},
        "assets": assets,
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    return manifest
