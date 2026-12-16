#!/usr/bin/env python3
"""Evaluate Apache-2.0 Scicom-intl/Tiny-Malaysian-STT-CTC with sherpa-onnx on FLEURS ms_my.

Runs on CPU (no GPU needed) on the exact same deterministic 40-clip FLEURS subset used by
benchmark.py so WER/CER/RTF are directly comparable against Malaysian Whisper.

    python ai/asr/eval_sherpa.py --model-dir /content/tiny-ctc \
        --parquet /content/cache/fleurs_ms_my_test.parquet -n 40 \
        --out /content/results/tiny-stt-ctc.json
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
from benchmark import TARGET_SR, load_fleurs  # noqa: E402
from metrics import cer_stats, corpus_rate, wer_stats  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model-dir", type=Path, required=True, help="Directory with model.int8.onnx and tokens.txt")
    ap.add_argument("--parquet", type=Path, required=True)
    ap.add_argument("-n", "--num-clips", type=int, default=40)
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()

    import sherpa_onnx

    model_file = args.model_dir / "model.int8.onnx"
    tokens_file = args.model_dir / "tokens.txt"
    if not model_file.exists() or not tokens_file.exists():
        raise FileNotFoundError(f"Expected model.int8.onnx and tokens.txt inside {args.model_dir}")

    t0 = time.perf_counter()
    recognizer = sherpa_onnx.OfflineRecognizer.from_zipformer_ctc(
        model=str(model_file),
        tokens=str(tokens_file),
        num_threads=args.threads,
        sample_rate=TARGET_SR,
        feature_dim=80,
        decoding_method="greedy_search",
    )
    load_s = time.perf_counter() - t0
    size_mb = round(model_file.stat().st_size / 1e6, 1)

    clips = load_fleurs(args.parquet, args.num_clips)
    wers, cers, proc, audio = [], [], 0.0, 0.0
    per_clip = []
    for clip in clips:
        t1 = time.perf_counter()
        stream = recognizer.create_stream()
        stream.accept_waveform(TARGET_SR, clip["audio"])
        recognizer.decode_stream(stream)
        hyp = stream.result.text.strip()
        dt = time.perf_counter() - t1
        dur = len(clip["audio"]) / TARGET_SR
        proc += dt
        audio += dur
        w, c = wer_stats(clip["reference"], hyp), cer_stats(clip["reference"], hyp)
        wers.append(w)
        cers.append(c)
        per_clip.append(
            {
                "id": clip["id"],
                "audio_s": round(dur, 2),
                "proc_s": round(dt, 4),
                "wer": round(w.rate, 4),
                "reference": clip["reference"],
                "hypothesis": hyp,
            }
        )

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "model": "Scicom-intl/Tiny-Malaysian-STT-CTC",
        "license": "apache-2.0",
        "runtime": "sherpa-onnx (CPU int8)",
        "size_mb": size_mb,
        "load_seconds": round(load_s, 2),
        "clips": len(clips),
        "wer": round(corpus_rate(wers), 4),
        "cer": round(corpus_rate(cers), 4),
        "median_clip_wer": round(statistics.median(w.rate for w in wers), 4),
        "rtf": round(proc / audio, 4),
        "caveat": "WER/CER measure transcription mismatch only. They are not pronunciation scores.",
        "per_clip": per_clip,
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Tiny-Malaysian-STT-CTC ({size_mb} MB): WER {report['wer']:.3f}  CER {report['cer']:.3f}  RTF {report['rtf']:.4f}")


if __name__ == "__main__":
    main()
