#!/usr/bin/env python3
"""End-to-end test of the dev ASR servers over HTTP, exactly as the browser Speaking Lab calls them.

Uses (a) real human FLEURS clips and (b) the repo's synthetic TTS phrase clips. Writes only text + timings.
    python ai/asr/e2e_test.py --parquet <fleurs.parquet> --ports 8765 8766 --out ai/results/e2e-dev-servers.json
"""

from __future__ import annotations

import argparse
import io
import json
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from benchmark import load_fleurs, load_tts_smoke  # noqa: E402
from metrics import wer_stats  # noqa: E402


def to_wav(samples: np.ndarray) -> bytes:
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()
    buf = io.BytesIO()
    with wave.open(buf, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16_000)
        w.writeframes(pcm)
    return buf.getvalue()


def post(port: int, body: bytes, origin: str | None = None, ctype: str = "audio/wav"):
    import http.client

    headers = {"Content-Type": ctype, "Content-Length": str(len(body))}
    if origin:
        headers["Origin"] = origin
    t = time.perf_counter()
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=120)
    try:
        conn.putrequest("POST", "/transcribe?lang=ms")
        for k, v in headers.items():
            conn.putheader(k, v)
        conn.endheaders()
        try:
            conn.send(body)
        except (BrokenPipeError, ConnectionResetError):
            pass
        resp = conn.getresponse()
        raw = resp.read()
        js = json.loads(raw) if raw else {}
        return resp.status, js, (time.perf_counter() - t) * 1000, dict(resp.getheaders())
    finally:
        conn.close()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--parquet", type=Path, required=True)
    ap.add_argument("--ports", type=int, nargs="+", default=[8765, 8766])
    ap.add_argument("--audio-dir", type=Path, default=Path("public/audio/samples/gemini"))
    ap.add_argument("-n", type=int, default=8)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()

    human = load_fleurs(args.parquet, args.n)
    synth = load_tts_smoke(args.audio_dir)[:5]
    report: dict = {"servers": {}, "safety": {}}

    for port in args.ports:
        health = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{port}/health").read())
        rows = []
        for kind, clips in (("human-fleurs", human), ("synthetic-tts", synth)):
            for c in clips:
                status, js, ms, _ = post(port, to_wav(c["audio"]))
                dur = len(c["audio"]) / 16_000
                rows.append(
                    {
                        "kind": kind,
                        "audio_s": round(dur, 2),
                        "http_ms": round(ms),
                        "server_infer_ms": js.get("infer_ms"),
                        "rtf": round(ms / 1000 / dur, 3),
                        "wer": round(wer_stats(c["reference"], js.get("text", "")).rate, 3),
                        "status": status,
                    }
                )
        def agg(kind: str) -> dict:
            r = [x for x in rows if x["kind"] == kind]
            lat = sorted(x["http_ms"] for x in r)
            return {
                "clips": len(r),
                "all_http_200": all(x["status"] == 200 for x in r),
                "median_http_ms": lat[len(lat) // 2],
                "max_http_ms": lat[-1],
                "median_rtf": sorted(x["rtf"] for x in r)[len(r) // 2],
                "mean_wer": round(sum(x["wer"] for x in r) / len(r), 3),
            }
        report["servers"][health["model"]] = {"health": health, "human": agg("human-fleurs"), "synthetic": agg("synthetic-tts"), "rows": rows}

    port = args.ports[0]
    s_big, _, _, _ = post(port, b"0" * (4 * 1024 * 1024 + 10))
    s_bad, _, _, _ = post(port, b"not a wav")
    _, _, _, h_ok = post(port, b"x", origin="http://localhost:5173")
    _, _, _, h_evil = post(port, b"x", origin="https://evil.example")
    report["safety"] = {
        "oversized_body_status": s_big,
        "non_wav_status": s_bad,
        "cors_allows_localhost_origin": h_ok.get("Access-Control-Allow-Origin") == "http://localhost:5173",
        "cors_blocks_foreign_origin": "Access-Control-Allow-Origin" not in h_evil,
        "no_wildcard_cors": h_ok.get("Access-Control-Allow-Origin") != "*",
    }
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    for model, r in report["servers"].items():
        print(model, "human:", r["human"], "\n   synthetic:", r["synthetic"])
    print("safety:", report["safety"])


if __name__ == "__main__":
    main()
