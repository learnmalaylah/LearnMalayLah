#!/usr/bin/env python3
"""Malaysian Malay ASR benchmark harness (CPU or GPU).

Runs one or more Whisper-family checkpoints over a *fixed, deterministic* subset of a test set and
records WER / CER / real-time-factor / model load time plus the exact environment, so results are
reproducible and honestly attributable (CPU vs Colab GPU).

Data sources
  --source fleurs     Real human read speech, google/fleurs `ms_my` test split (CC-BY-4.0).
                      Needs the parquet file (see ai/asr/fetch_fleurs.py).
  --source tts-smoke  Synthetic TTS clips already in the repo (public/audio/samples/gemini).
                      NOT human speech; only a short-phrase smoke test. Never use as accuracy evidence.

Nothing is uploaded; no audio is written to disk. Output JSON contains only reference / hypothesis
text and metrics (small enough to commit).

Reminder: WER measures transcription mismatch, NOT pronunciation quality.
"""

from __future__ import annotations

import argparse
import io
import json
import os
import platform
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from metrics import ErrorStats, cer_stats, corpus_rate, wer_stats  # noqa: E402

TARGET_SR = 16_000


def resample(audio: np.ndarray, sr: int) -> np.ndarray:
    if sr == TARGET_SR:
        return audio.astype(np.float32)
    n = int(round(len(audio) * TARGET_SR / sr))
    x_old = np.linspace(0.0, 1.0, num=len(audio), endpoint=False)
    x_new = np.linspace(0.0, 1.0, num=n, endpoint=False)
    return np.interp(x_new, x_old, audio).astype(np.float32)  # adequate for ASR smoke tests


def decode_audio(raw: bytes) -> np.ndarray:
    import soundfile as sf

    data, sr = sf.read(io.BytesIO(raw), dtype="float32", always_2d=False)
    if data.ndim > 1:
        data = data.mean(axis=1)
    return resample(data, sr)


def load_fleurs(parquet: Path, n: int) -> list[dict]:
    import pyarrow.parquet as pq

    pf = pq.ParquetFile(parquet)
    total = pf.metadata.num_rows
    stride = max(1, total // n)
    wanted = set(range(0, total, stride))
    wanted = set(sorted(wanted)[:n])
    clips: list[dict] = []
    offset = 0
    for batch in pf.iter_batches(batch_size=64):
        rows = batch.to_pylist()
        for i, row in enumerate(rows):
            if offset + i in wanted:
                audio = decode_audio(row["audio"]["bytes"])
                clips.append(
                    {
                        "id": str(row["id"]),
                        "reference": row["transcription"],
                        "audio": audio,
                        "gender": row.get("gender"),
                    }
                )
        offset += len(rows)
    return clips


def load_tts_smoke(audio_dir: Path) -> list[dict]:
    manifest = json.loads((audio_dir / "samples.json").read_text(encoding="utf-8"))
    clips = []
    for s in manifest["samples"]:
        if s["lang"] != "ms-MY":
            continue
        clips.append(
            {
                "id": s["slug"],
                "reference": s["text"],
                "audio": decode_audio((audio_dir / s["filename"]).read_bytes()),
                "gender": s.get("voiceLabel"),
            }
        )
    return clips


def env_info() -> dict:
    import torch
    import transformers

    info = {
        "python": platform.python_version(),
        "platform": platform.platform(),
        "cpu": next(
            (
                line.split(":", 1)[1].strip()
                for line in Path("/proc/cpuinfo").read_text().splitlines()
                if line.startswith("model name")
            ),
            platform.processor(),
        )
        if Path("/proc/cpuinfo").exists()
        else platform.processor(),
        "cpu_threads": torch.get_num_threads(),
        "torch": torch.__version__,
        "transformers": transformers.__version__,
        "cuda": torch.cuda.is_available(),
        "gpu": torch.cuda.get_device_name(0) if torch.cuda.is_available() else None,
    }
    return info


def run_model(model_id: str, clips: list[dict], device: str, language: str, num_beams: int) -> dict:
    import torch
    from transformers import WhisperForConditionalGeneration, WhisperProcessor

    dtype = torch.float16 if device == "cuda" else torch.float32
    t0 = time.perf_counter()
    processor = WhisperProcessor.from_pretrained(model_id)
    model = WhisperForConditionalGeneration.from_pretrained(model_id, torch_dtype=dtype).to(device).eval()
    load_s = time.perf_counter() - t0
    params_m = sum(p.numel() for p in model.parameters()) / 1e6

    # Warm-up so the first clip does not absorb one-off allocation cost.
    warm = processor(np.zeros(TARGET_SR, dtype=np.float32), sampling_rate=TARGET_SR, return_tensors="pt")
    with torch.inference_mode():
        model.generate(warm.input_features.to(device, dtype), language=language, task="transcribe", max_new_tokens=8)

    wer_list: list[ErrorStats] = []
    cer_list: list[ErrorStats] = []
    per_clip = []
    total_audio = 0.0
    total_proc = 0.0
    for clip in clips:
        dur = len(clip["audio"]) / TARGET_SR
        t1 = time.perf_counter()
        feats = processor(clip["audio"], sampling_rate=TARGET_SR, return_tensors="pt").input_features
        with torch.inference_mode():
            ids = model.generate(
                feats.to(device, dtype),
                language=language,
                task="transcribe",
                num_beams=num_beams,
                max_new_tokens=220,
            )
        hyp = processor.batch_decode(ids, skip_special_tokens=True)[0].strip()
        proc = time.perf_counter() - t1
        total_audio += dur
        total_proc += proc
        w, c = wer_stats(clip["reference"], hyp), cer_stats(clip["reference"], hyp)
        wer_list.append(w)
        cer_list.append(c)
        per_clip.append(
            {
                "id": clip["id"],
                "audio_s": round(dur, 2),
                "proc_s": round(proc, 3),
                "wer": round(w.rate, 4),
                "reference": clip["reference"],
                "hypothesis": hyp,
            }
        )

    result = {
        "model": model_id,
        "params_millions": round(params_m, 1),
        "load_seconds": round(load_s, 2),
        "clips": len(clips),
        "wer": round(corpus_rate(wer_list), 4),
        "cer": round(corpus_rate(cer_list), 4),
        "median_clip_wer": round(statistics.median(s.rate for s in wer_list), 4),
        "empty_outputs": sum(1 for c in per_clip if not c["hypothesis"]),
        "rtf": round(total_proc / total_audio, 3),  # processing seconds per audio second (lower is faster)
        "total_audio_s": round(total_audio, 1),
        "per_clip": per_clip,
    }
    del model
    return result


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--models", nargs="+", required=True)
    ap.add_argument("--source", choices=["fleurs", "tts-smoke"], default="fleurs")
    ap.add_argument("--parquet", type=Path, help="FLEURS ms_my test parquet (for --source fleurs)")
    ap.add_argument("--audio-dir", type=Path, default=Path("public/audio/samples/gemini"))
    ap.add_argument("-n", "--num-clips", type=int, default=40)
    ap.add_argument("--language", default="ms")
    ap.add_argument("--num-beams", type=int, default=1)
    ap.add_argument("--device", choices=["auto", "cpu", "cuda"], default="auto")
    ap.add_argument("--threads", type=int, default=0, help="CPU threads (0 = torch default)")
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()

    import torch

    if args.threads:
        torch.set_num_threads(args.threads)
    device = "cuda" if (args.device == "auto" and torch.cuda.is_available()) or args.device == "cuda" else "cpu"

    if args.source == "fleurs":
        if not args.parquet:
            ap.error("--parquet is required for --source fleurs")
        clips = load_fleurs(args.parquet, args.num_clips)
        dataset = {
            "name": "google/fleurs ms_my test",
            "license": "CC-BY-4.0",
            "kind": "human read speech",
            "selection": f"{len(clips)} clips, evenly strided across the test split (deterministic)",
        }
    else:
        clips = load_tts_smoke(args.audio_dir)
        dataset = {
            "name": "repo Gemini TTS audition clips (ms-MY)",
            "license": "project-generated",
            "kind": "SYNTHETIC speech - NOT human, NOT accent evidence",
            "selection": f"{len(clips)} clips",
        }

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "device": device,
        "decoding": {"num_beams": args.num_beams, "language": args.language, "task": "transcribe"},
        "environment": env_info(),
        "dataset": dataset,
        "caveat": "WER/CER measure transcription mismatch only. They are not pronunciation scores.",
        "results": [],
    }
    for m in args.models:
        print(f"== {m} on {device}", flush=True)
        r = run_model(m, clips, device, args.language, args.num_beams)
        print(f"   WER {r['wer']:.3f}  CER {r['cer']:.3f}  RTF {r['rtf']:.3f}  load {r['load_seconds']}s", flush=True)
        report["results"].append(r)
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
    main()
