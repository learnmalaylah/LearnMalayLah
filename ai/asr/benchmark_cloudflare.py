#!/usr/bin/env python3
"""
Benchmark Cloudflare Workers AI (@cf/openai/whisper-large-v3-turbo) on:
  1. The exact 40 Malaysian Malay FLEURS clips (/tmp/clips/meta.json)
  2. Short curriculum clips (/tmp/synth/meta.json if present)
  3. Adversarial stress tests: background noise (10 dB SNR), omitted words (truncated clip),
     deliberately incorrect answers (false-accept check), and 3-second pure silence.
  4. Real Cloudflare Neuron consumption queried from GraphQL `aiInferenceAdaptiveGroups`.

Never passes the expected text into `initial_prompt` (prevents biased false acceptance).
Never hardcodes credentials; reads CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN.
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import math
import os
import random
import statistics
import struct
import sys
import time
import urllib.request
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from ai.asr.metrics import cer_stats, corpus_rate, normalize_text, wer_stats  # noqa: E402


def wer(refs: list[str], hyps: list[str]) -> float:
    return corpus_rate([wer_stats(r, h) for r, h in zip(refs, hyps)])


def cer(refs: list[str], hyps: list[str]) -> float:
    return corpus_rate([cer_stats(r, h) for r, h in zip(refs, hyps)])

MODEL_ID = "@cf/openai/whisper-large-v3-turbo"
NEURONS_PER_AUDIO_MIN = 46.63


def query_graphql_neurons(account_id: str, token: str) -> dict:
    today = time.strftime("%Y-%m-%d", time.gmtime())
    yesterday = time.strftime("%Y-%m-%d", time.gmtime(time.time() - 86400))
    tomorrow = time.strftime("%Y-%m-%d", time.gmtime(time.time() + 86400))
    q = {
        "query": """
        query($accountTag: string!, $since: Date!, $until: Date!) {
          viewer {
            accounts(filter: {accountTag: $accountTag}) {
              aiInferenceAdaptiveGroups(limit: 50, filter: {date_geq: $since, date_leq: $until}) {
                sum { totalNeurons }
                count
                dimensions { modelId }
              }
            }
          }
        }
        """,
        "variables": {"accountTag": account_id, "since": yesterday, "until": tomorrow},
    }
    req = urllib.request.Request(
        "https://api.cloudflare.com/client/v4/graphql",
        data=json.dumps(q).encode("utf-8"),
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            body = json.loads(r.read().decode("utf-8"))
        groups = (
            body.get("data", {})
            .get("viewer", {})
            .get("accounts", [{}])[0]
            .get("aiInferenceAdaptiveGroups", [])
        )
        total_neurons = sum(float((g.get("sum") or {}).get("totalNeurons") or 0) for g in groups)
        total_calls = sum(int(g.get("count") or 0) for g in groups)
        return {"date_utc": today, "total_neurons": round(total_neurons, 3), "total_calls": total_calls, "groups": groups}
    except Exception as e:
        return {"error": str(e)}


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


def read_wav_pcm16(path: Path) -> tuple[list[int], int]:
    import soundfile as sf

    data, sr = sf.read(str(path), dtype="float32")
    if getattr(data, "ndim", 1) > 1:
        data = data.mean(axis=1)
    samples = [max(-32768, min(32767, int(x * 32767.0))) for x in data]
    return samples, int(sr)


def encode_wav_pcm16(samples: list[int], sr: int = 16000) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        clipped = [max(-32768, min(32767, int(s))) for s in samples]
        wf.writeframes(struct.pack(f"<{len(clipped)}h", *clipped))
    return buf.getvalue()


def add_white_noise(samples: list[int], snr_db: float = 10.0) -> list[int]:
    rng = random.Random(42)
    sig_power = sum(s * s for s in samples) / max(1, len(samples))
    noise_std = math.sqrt(sig_power / (10 ** (snr_db / 10.0))) if sig_power > 0 else 50.0
    return [int(s + rng.gauss(0, noise_std)) for s in samples]


def word_match_rate(expected: str, hyp: str) -> float:
    e_words = normalize_text(expected).split()
    h_words = normalize_text(hyp).split()
    if not e_words:
        return 0.0
    matched = sum(1 for w in e_words if w in h_words)
    return matched / len(e_words)


def main() -> int:
    parser = argparse.ArgumentParser(description="Benchmark Cloudflare Whisper Large V3 Turbo")
    parser.add_argument("--clips-dir", default="/tmp/clips")
    parser.add_argument("--synth-dir", default="/tmp/synth")
    parser.add_argument("--out", default="ai/results/cloudflare-whisper-turbo.json")
    parser.add_argument("--max-clips", type=int, default=40)
    args = parser.parse_args()

    account_id = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "").strip()
    token = os.environ.get("CLOUDFLARE_API_TOKEN", "").strip()
    if not account_id or not token:
        print("Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN", file=sys.stderr)
        return 2

    neurons_before = query_graphql_neurons(account_id, token)

    # 1. Exact 40 Malaysian Malay FLEURS clips
    clips_dir = Path(args.clips_dir)
    meta = json.loads((clips_dir / "meta.json").read_text())[: args.max_clips]
    rows = []
    refs, hyps = [], []

    for item in meta:
        fname = item.get("file") or f"{item['id']}.wav"
        ref = item.get("reference") or item.get("text") or ""
        audio_s = float(item.get("audio_s") or item.get("duration_sec") or 0)
        wav_bytes = (clips_dir / fname).read_bytes()
        hyp, ms, dur = call_cloudflare_rest(account_id, token, wav_bytes, "ms")
        refs.append(ref)
        hyps.append(hyp)
        exact = normalize_text(ref) == normalize_text(hyp)
        clip_sec = dur or audio_s
        rows.append(
            {
                "id": item.get("id", fname),
                "duration_sec": round(clip_sec, 2),
                "upload_bytes_wav": len(wav_bytes),
                "latency_ms": round(ms, 1),
                "exact_match": exact,
                "ref": ref,
                "hyp": hyp,
                "est_neurons_proportional": round((clip_sec / 60.0) * NEURONS_PER_AUDIO_MIN, 2),
            }
        )

    # 2. Short curriculum clips (/tmp/synth/meta.json)
    curriculum_rows = []
    synth_meta_path = Path(args.synth_dir) / "meta.json"
    if synth_meta_path.exists():
        synth_meta = json.loads(synth_meta_path.read_text())
        for item in synth_meta:
            sfname = item.get("file") or f"{item['id']}.wav"
            fpath = Path(args.synth_dir) / sfname
            if not fpath.exists():
                continue
            wav_bytes = fpath.read_bytes()
            hyp, ms, dur = call_cloudflare_rest(account_id, token, wav_bytes, "ms")
            ref = item.get("reference") or item.get("text") or ""
            curriculum_rows.append(
                {
                    "file": sfname,
                    "ref": ref,
                    "hyp": hyp,
                    "exact_match": normalize_text(ref) == normalize_text(hyp),
                    "word_match_rate": round(word_match_rate(ref, hyp), 3),
                    "latency_ms": round(ms, 1),
                    "duration_sec": round(dur or float(item.get("audio_s") or 0), 2),
                }
            )

    # 3. Adversarial stress checks (silence, 10 dB white noise, omitted words, deliberately wrong answer)
    stress = {}
    # 3a. 3-second pure silence
    silence_wav = encode_wav_pcm16([0] * (16000 * 3), 16000)
    sil_hyp, sil_ms, _ = call_cloudflare_rest(account_id, token, silence_wav, "ms")
    stress["silence_3s"] = {
        "hyp": sil_hyp,
        "latency_ms": round(sil_ms, 1),
        "empty_as_expected": len(normalize_text(sil_hyp)) == 0,
    }

    # 3b. 10 dB white noise on 3 FLEURS clips
    noisy_refs, noisy_hyps = [], []
    for item in meta[:3]:
        fname = item.get("file") or f"{item['id']}.wav"
        samples, sr = read_wav_pcm16(clips_dir / fname)
        noisy_wav = encode_wav_pcm16(add_white_noise(samples, 10.0), sr)
        nhyp, _, _ = call_cloudflare_rest(account_id, token, noisy_wav, "ms")
        noisy_refs.append(item.get("reference") or item.get("text") or "")
        noisy_hyps.append(nhyp)
    stress["noise_10db_3clips"] = {
        "wer": round(wer(noisy_refs, noisy_hyps), 4),
        "cer": round(cer(noisy_refs, noisy_hyps), 4),
    }

    # 3c. Omitted words (truncate last 40% of 3 FLEURS clips — should NOT reach >= 0.85 match)
    omitted_false_accepts = 0
    for item in meta[:3]:
        fname = item.get("file") or f"{item['id']}.wav"
        samples, sr = read_wav_pcm16(clips_dir / fname)
        trunc_wav = encode_wav_pcm16(samples[: int(len(samples) * 0.6)], sr)
        thyp, _, _ = call_cloudflare_rest(account_id, token, trunc_wav, "ms")
        ref = item.get("reference") or item.get("text") or ""
        if word_match_rate(ref, thyp) >= 0.85:
            omitted_false_accepts += 1
    stress["omitted_words_3clips"] = {
        "false_accepts": omitted_false_accepts,
        "total": 3,
    }

    # 3d. Deliberately incorrect answers (compare transcript of clip i against expected text of clip i+1)
    wrong_false_accepts = 0
    for i in range(len(rows)):
        wrong_ref = rows[(i + 1) % len(rows)]["ref"]
        if word_match_rate(wrong_ref, rows[i]["hyp"]) >= 0.6:
            wrong_false_accepts += 1
    stress["wrong_answer_40pairs"] = {
        "false_accepts": wrong_false_accepts,
        "total": len(rows),
        "false_accept_rate": round(wrong_false_accepts / max(1, len(rows)), 4),
    }

    # Wait briefly for Cloudflare analytics ingestion, then query Neurons after
    time.sleep(5)
    neurons_after = query_graphql_neurons(account_id, token)

    total_sec = sum(r["duration_sec"] for r in rows)
    latencies = [r["latency_ms"] for r in rows]
    summary = {
        "model": MODEL_ID,
        "timestamp_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "fleurs_40": {
            "clips": len(rows),
            "wer": round(wer(refs, hyps), 4),
            "cer": round(cer(refs, hyps), 4),
            "exact_match_rate": round(sum(1 for r in rows if r["exact_match"]) / max(1, len(rows)), 4),
            "median_latency_ms": round(statistics.median(latencies), 1),
            "p95_latency_ms": round(sorted(latencies)[int(len(latencies) * 0.95)], 1),
            "total_audio_sec": round(total_sec, 2),
            "est_neurons_proportional": round((total_sec / 60.0) * NEURONS_PER_AUDIO_MIN, 2),
        },
        "curriculum_short": {
            "clips": len(curriculum_rows),
            "exact_match": sum(1 for r in curriculum_rows if r["exact_match"]),
            "wer": round(wer([r["ref"] for r in curriculum_rows], [r["hyp"] for r in curriculum_rows]), 4) if curriculum_rows else None,
            "rows": curriculum_rows,
        },
        "stress": stress,
        "neurons_graphql": {
            "before": neurons_before,
            "after": neurons_after,
            "delta_neurons": round(
                float(neurons_after.get("total_neurons", 0)) - float(neurons_before.get("total_neurons", 0)), 3
            ) if "total_neurons" in neurons_after and "total_neurons" in neurons_before else None,
            "delta_calls": (
                int(neurons_after.get("total_calls", 0)) - int(neurons_before.get("total_calls", 0))
            ) if "total_calls" in neurons_after and "total_calls" in neurons_before else None,
        },
        "rows": rows,
    }
    Path(args.out).write_text(json.dumps(summary, indent=2, ensure_ascii=False))
    print(json.dumps({k: v for k, v in summary.items() if k != "rows"}, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
