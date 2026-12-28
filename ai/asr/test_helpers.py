"""Unit tests for LoRA manifest safety guards and mobile asset processing."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).parents[1]))

from finetune_lora import validate_manifest  # noqa: E402


def test_validate_manifest_rejects_missing_consent(tmp_path: Path):
    audio = tmp_path / "a.wav"
    audio.write_bytes(b"fake")
    manifest = tmp_path / "m.jsonl"
    manifest.write_text(json.dumps({"audio": str(audio), "text": "Selamat pagi", "consent": False}) + "\n")
    with pytest.raises(ValueError, match="consent"):
        validate_manifest(manifest)


def test_validate_manifest_accepts_consented_row(tmp_path: Path):
    audio = tmp_path / "a.wav"
    audio.write_bytes(b"fake")
    manifest = tmp_path / "m.jsonl"
    manifest.write_text(json.dumps({"audio": str(audio), "text": "Selamat pagi", "consent": True}) + "\n")
    rows = validate_manifest(manifest)
    assert len(rows) == 1
    assert rows[0]["text"] == "Selamat pagi"


def test_asset_processor_creates_webp_and_manifest(tmp_path: Path):
    PIL = pytest.importorskip("PIL.Image")
    from assets.process import process_directory

    raw = tmp_path / "raw"
    out = tmp_path / "out"
    raw.mkdir()
    img = PIL.new("RGB", (800, 800), color=(15, 107, 79))
    img.save(raw / "nasi-lemak.png")

    manifest = process_directory(raw, out, max_side=512, budget_kb=40, provenance={"licence": "Apache-2.0"})
    assert len(manifest["assets"]) == 1
    asset = manifest["assets"][0]
    assert asset["width"] == 512
    assert asset["within_budget"] is True
    assert (out / "nasi-lemak.webp").exists()
    assert (out / "manifest.json").exists()
