#!/usr/bin/env python3
"""Optional LoRA fine-tuning scaffold for Whisper on consented Malaysian Malay recordings.

Do NOT run unless benchmarking shows a real domain gap on LearnMalayLah phrases.
Requires:
  1. A JSONL manifest where every row has {"audio": "...", "text": "...", "consent": true}.
  2. An explicitly licensed base model (e.g. openai/whisper-small, Apache-2.0) unless
     --allow-unlicensed-research is passed for private research.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from benchmark import TARGET_SR, decode_audio  # noqa: E402

UNLICENSED_PREFIXES = ("mesolitica/",)


def validate_manifest(manifest_path: Path) -> list[dict]:
    if not manifest_path.exists():
        raise FileNotFoundError(f"Manifest not found: {manifest_path}")
    rows = [json.loads(line) for line in manifest_path.read_text(encoding="utf-8").splitlines() if line.strip()]
    if not rows:
        raise ValueError("Manifest is empty.")
    for idx, row in enumerate(rows):
        if row.get("consent") is not True:
            raise ValueError(f"Row {idx} missing explicit consent=true. Refusing to train.")
        audio_path = Path(row.get("audio", ""))
        if not audio_path.exists():
            raise FileNotFoundError(f"Row {idx} audio not found: {audio_path}")
        if not str(row.get("text", "")).strip():
            raise ValueError(f"Row {idx} has empty transcript text.")
    return rows


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--base", default="openai/whisper-small")
    ap.add_argument("--manifest", type=Path, required=True)
    ap.add_argument("--epochs", type=int, default=3)
    ap.add_argument("--lr", type=float, default=1e-4)
    ap.add_argument("--batch", type=int, default=8)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--allow-unlicensed-research", action="store_true")
    args = ap.parse_args()

    if args.base.startswith(UNLICENSED_PREFIXES) and not args.allow_unlicensed_research:
        raise SystemExit(
            f"Refusing to fine-tune {args.base}: no declared commercial licence. "
            "Use openai/whisper-small (Apache-2.0) or pass --allow-unlicensed-research for private experiments."
        )

    rows = validate_manifest(args.manifest)

    import torch
    from peft import LoraConfig, get_peft_model
    from torch.utils.data import DataLoader, Dataset
    from transformers import WhisperForConditionalGeneration, WhisperProcessor

    device = "cuda" if torch.cuda.is_available() else "cpu"
    processor = WhisperProcessor.from_pretrained(args.base, language="ms", task="transcribe")
    model = WhisperForConditionalGeneration.from_pretrained(args.base)
    lora_cfg = LoraConfig(r=16, lora_alpha=32, target_modules=["q_proj", "v_proj"], lora_dropout=0.05, bias="none")
    model = get_peft_model(model, lora_cfg).to(device)
    model.print_trainable_parameters()

    class ClipDataset(Dataset):
        def __len__(self) -> int:
            return len(rows)

        def __getitem__(self, i: int) -> dict:
            audio = decode_audio(Path(rows[i]["audio"]).read_bytes())
            feats = processor.feature_extractor(audio, sampling_rate=TARGET_SR, return_tensors="pt").input_features[0]
            labels = processor.tokenizer(rows[i]["text"]).input_ids
            return {"input_features": feats, "labels": labels}

    def collate(batch: list[dict]) -> dict:
        feats = torch.stack([b["input_features"] for b in batch])
        max_len = max(len(b["labels"]) for b in batch)
        pad_id = processor.tokenizer.pad_token_id
        labels = torch.full((len(batch), max_len), -100, dtype=torch.long)
        for i, b in enumerate(batch):
            t = torch.tensor(b["labels"], dtype=torch.long)
            t[t == pad_id] = -100
            labels[i, : len(t)] = t
        return {"input_features": feats, "labels": labels}

    loader = DataLoader(ClipDataset(), batch_size=args.batch, shuffle=True, collate_fn=collate)
    opt = torch.optim.AdamW(model.parameters(), lr=args.lr)
    model.train()
    for epoch in range(1, args.epochs + 1):
        total_loss = 0.0
        for batch in loader:
            opt.zero_grad()
            out = model(
                input_features=batch["input_features"].to(device),
                labels=batch["labels"].to(device),
            )
            out.loss.backward()
            opt.step()
            total_loss += float(out.loss.item())
        print(f"epoch {epoch}/{args.epochs} loss={total_loss / max(1, len(loader)):.4f}")

    args.out.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(args.out)
    processor.save_pretrained(args.out)
    print(f"Saved LoRA adapter to {args.out} (do NOT commit model weights to git).")


if __name__ == "__main__":
    main()
