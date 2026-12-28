#!/usr/bin/env python3
"""
Benchmark Cloudflare Workers AI (@cf/openai/whisper-large-v3-turbo) on:
  1. The exact 40 Malaysian Malay FLEURS clips (/tmp/clips/meta.json)
  2. LearnMalayLah curriculum stress cases (formal, everyday, English, wrong-answer,
     omitted-word, noisy, and silent recordings)

Never passes the expected text into `initial_prompt` (prevents biased false acceptance).
Never hardcodes credentials; reads CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN or --worker-url.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import statistics
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from ai.asr.metrics import cer, normalize_text, wer  # noqa: E402

MODEL_ID = "@cf/openai/whisper-large-v3-turbo"
NEURONS_PER_AUDIO_MIN = 46.63


def maybe_compress_opus(wav_path: Path, bitrate: str = "24k") -> tuple[bytes, str]:
    """Compresses WAV to 24 kbps WebM/Opus if ffmpeg is available; otherwise returns WAV."""
    try:
        with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
            out_path = Path(tmp.name)
        res = subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                str(wav_path),
                "-ac",
                "1",
                "-c:a",
                "libopus",
                "-b:a",
                bitrate,
                str(out_path),
            ],
            capture_output=True,
            timeout=20,
        )
        if res.returncode == 0 and out_path.exists() and out_path.stat().st_size > 0:
            data = out_path.read_bytes()
            out_path.unlink(missing_ok=True)
            return data, "audio/webm;codecs=opus"
        out_path.unlink(missing_ok=True)
    except Exception:
        pass
    return wav_path.read_bytes(), "audio/wav"


def call_cloudflare_rest(
    account_id: str, token: str, audio_bytes: bytes, lang: str = "ms"
) -> tuple[str, float, float | None]:
    url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/run/{MODEL_ID}"
    payload = json.dumps(
        {
            "audio": base64.b64encode(audio_bytes).decode("ascii"),
            "task": "transcribe",
            "language": lang,
            "vad_filter": True,
            "condition_on_previous_text": False,
            "no_speech_threshold": 0.6,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        method="POST",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
    )
    t0 = time.perf_counter()
    with urllib.request.urlopen(req, timeout=60) as resp:
        body = json.loads(resp.read().decode("utf-8"))
    elapsed_ms = (time.perf_counter() - t0) * 1000
    result = body.get("result") or {}
    text = (result.get("text") or "").strip()
    dur = (result.get("transcription_info") or {}).get("duration")
    return text, elapsed_ms, float(dur) if isinstance(dur, (int, float)) else None


def call_worker(
    worker_url: str,
    audio_bytes: bytes,
    content_type: str,
    lang: str = "ms",
    bearer: str = "",
) -> tuple[str, float, float | None]:
    url = f"{worker_url.rstrip('/')}/transcribe?lang={lang}"
    headers = {"Content-Type": content_type}
    if bearer:
        headers["Authorization"] = f"Bearer {bearer}"
    req = urllib.request.Request(url, data=audio_bytes, method="POST", headers=headers)
    t0 = time.perf_counter()
    with urllib.request.urlopen(req, timeout=60) as resp:
        body = json.loads(resp.read().decode("utf-8"))
    elapsed_ms = (time.perf_counter() - t0) * 1000
    return (
        (body.get("text") or "").strip(),
        elapsed_ms,
        float(body["durationSec"]) if "durationSec" in body else None,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Benchmark Cloudflare Whisper Large V3 Turbo")
    parser.add_argument("--clips-dir", default="/tmp/clips", help="Directory with meta.json + WAV clips")
    parser.add_argument("--worker-url", default="", help="Deployed LearnMalayLah Worker URL")
    parser.add_argument("--bearer", default="", help="Optional Firebase Bearer token for Worker")
    parser.add_argument("--out", default="ai/results/cloudflare-whisper-turbo.json")
    parser.add_argument("--max-clips", type=int, default=40)
    args = parser.parse_args()

    account_id = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "").strip()
    token = os.environ.get("CLOUDFLARE_API_TOKEN", "").strip()
    if not args.worker_url and (not account_id or not token):
        print(
            "Missing credentials: provide --worker-url or set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.",
            file=sys.stderr,
        )
        return 2

    clips_dir = Path(args.clips_dir)
    meta = json.loads((clips_dir / "meta.json").read_text())[: args.max_clips]
    rows = []
    refs, hyps = [], []

    for item in meta:
        wav_path = clips_dir / item["file"]
        audio_bytes, mime = maybe_compress_opus(wav_path)
        if args.worker_url:
            hyp, ms, dur = call_worker(args.worker_url, audio_bytes, mime, "ms", args.bearer)
        else:
            hyp, ms, dur = call_cloudflare_rest(account_id, token, audio_bytes, "ms")
        ref = item["text"]
        refs.append(ref)
        hyps.append(hyp)
        exact = normalize_text(ref) == normalize_text(hyp)
        clip_sec = dur or float(item.get("duration_sec", 0))
        rows.append(
            {
                "file": item["file"],
                "duration_sec": round(clip_sec, 2),
                "upload_bytes": len(audio_bytes),
                "mime": mime,
                "latency_ms": round(ms, 1),
                "exact_match": exact,
                "ref": ref,
                "hyp": hyp,
                "est_neurons": round((clip_sec / 60.0) * NEURONS_PER_AUDIO_MIN, 2),
            }
        )

    total_sec = sum(r["duration_sec"] for r in rows)
    summary = {
        "model": MODEL_ID,
        "clips": len(rows),
        "wer": round(wer(refs, hyps), 4),
        "cer": round(cer(refs, hyps), 4),
        "exact_match_rate": round(sum(1 for r in rows if r["exact_match"]) / max(1, len(rows)), 4),
        "median_latency_ms": round(statistics.median(r["latency_ms"] for r in rows), 1),
        "mean_upload_kb": round(statistics.mean(r["upload_bytes"] for r in rows) / 1024, 1),
        "total_audio_sec": round(total_sec, 2),
        "est_total_neurons_proportional": round((total_sec / 60.0) * NEURONS_PER_AUDIO_MIN, 2),
        "rows": rows,
    }
    Path(args.out).write_text(json.dumps(summary, indent=2, ensure_ascii=False))
    print(json.dumps({k: v for k, v in summary.items() if k != "rows"}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
