#!/usr/bin/env python3
"""Speech-model optimisation experiment: Hugging Face Whisper -> CTranslate2 (int8) via faster-whisper.

Measures, on the SAME deterministic clip subset as benchmark.py:
  * on-disk size (fp32 safetensors vs int8 CT2)
  * WER / CER (does int8 hurt accuracy?)
  * real-time factor on this machine

Works on CPU (int8) and on a Colab GPU (float16 / int8_float16). Converted weights are written to a
cache directory OUTSIDE the repo (never committed).

    python ai/asr/optimize.py --model mesolitica/malaysian-whisper-base --parquet <fleurs.parquet> \
        --compute-type int8 --out ai/results/ct2-int8-base.json
"""

from __future__ import annotations

import argparse
import json
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from benchmark import TARGET_SR, env_info, load_fleurs  # noqa: E402
from metrics import cer_stats, corpus_rate, wer_stats  # noqa: E402


def dir_size_mb(path: Path) -> float:
    return round(sum(f.stat().st_size for f in path.rglob("*") if f.is_file()) / 1e6, 1)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", required=True)
    ap.add_argument("--parquet", type=Path, required=True)
    ap.add_argument("-n", "--num-clips", type=int, default=40)
    ap.add_argument("--compute-type", default="int8", help="int8 | int8_float16 | float16 | float32")
    ap.add_argument("--cache", type=Path, default=Path.home() / ".cache" / "lml-ai" / "ct2")
    ap.add_argument("--threads", type=int, default=0)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()

    from ctranslate2.converters import TransformersConverter
    from faster_whisper import WhisperModel
    from huggingface_hub import snapshot_download

    out_dir = args.cache / (args.model.replace("/", "__") + f"__{args.compute_type}")
    src_dir = Path(snapshot_download(args.model))
    fp32_mb = round(sum(f.stat().st_size for f in src_dir.glob("*.safetensors")) / 1e6, 1)

    t0 = time.perf_counter()
    if not out_dir.exists():
        TransformersConverter(
            str(src_dir), copy_files=["tokenizer.json", "preprocessor_config.json"]
        ).convert(str(out_dir), quantization=args.compute_type.replace("float16", "float16"), force=False)
    convert_s = time.perf_counter() - t0
    ct2_mb = dir_size_mb(out_dir)

    device = "cpu"
    try:
        import torch

        device = "cuda" if torch.cuda.is_available() else "cpu"
    except Exception:  # noqa: BLE001
        pass
    t1 = time.perf_counter()
    model = WhisperModel(str(out_dir), device=device, compute_type=args.compute_type, cpu_threads=args.threads)
    load_s = time.perf_counter() - t1

    clips = load_fleurs(args.parquet, args.num_clips)
    model.transcribe(clips[0]["audio"][:TARGET_SR], language="ms", beam_size=1)  # warm-up

    wers, cers, proc, audio = [], [], 0.0, 0.0
    per_clip = []
    for clip in clips:
        t = time.perf_counter()
        segs, _ = model.transcribe(clip["audio"], language="ms", beam_size=1, without_timestamps=True)
        hyp = " ".join(s.text.strip() for s in segs).strip()
        dt = time.perf_counter() - t
        dur = len(clip["audio"]) / TARGET_SR
        proc += dt
        audio += dur
        wers.append(wer_stats(clip["reference"], hyp))
        cers.append(cer_stats(clip["reference"], hyp))
        per_clip.append({"id": clip["id"], "reference": clip["reference"], "hypothesis": hyp, "wer": round(wers[-1].rate, 4)})

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "model": args.model,
        "runtime": f"faster-whisper / CTranslate2 {args.compute_type}",
        "device": device,
        "environment": env_info(),
        "size_mb": {"hf_fp32_safetensors": fp32_mb, "ct2": ct2_mb},
        "convert_seconds": round(convert_s, 1),
        "load_seconds": round(load_s, 2),
        "clips": len(clips),
        "wer": round(corpus_rate(wers), 4),
        "cer": round(corpus_rate(cers), 4),
        "median_clip_wer": round(statistics.median(w.rate for w in wers), 4),
        "rtf": round(proc / audio, 3),
        "caveat": "WER/CER measure transcription mismatch only. They are not pronunciation scores.",
        "per_clip": per_clip,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if k not in ("per_clip", "environment")}, indent=2))


if __name__ == "__main__":
    main()
