#!/usr/bin/env python3
"""Local development ASR server for the experimental Speaking Lab.

    python ai/asr/serve.py --model mesolitica/malaysian-whisper-base

*** Development only. *** Not a production hosting solution (single process, no auth, no rate-limit).

Privacy / safety properties
  * Binds to 127.0.0.1 by default.
  * CORS only for localhost origins (the Vite dev/preview server), never "*".
  * Audio is decoded in memory and dropped after the response. Nothing is written to disk, and request
    bodies are never logged.
  * Body size capped (4 MB ~ 2 minutes of 16 kHz PCM16).

API
  GET  /health                       -> {"ok": true, "model": "...", "device": "cpu|cuda"}
  POST /transcribe?lang=ms|en        body: audio/wav (PCM16 mono 16 kHz)  -> {"text": "...", "model": "...",
                                                                              "audio_seconds": 1.2, "infer_ms": 640}
"""

from __future__ import annotations

import argparse
import io
import json
import re
import time
import wave
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlparse

import numpy as np

MAX_BODY = 4 * 1024 * 1024
LOCAL_ORIGIN = re.compile(r"^https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$")


class Recogniser:
    def __init__(self, model_id: str, device: str) -> None:
        import torch
        from transformers import WhisperForConditionalGeneration, WhisperProcessor

        self.torch = torch
        self.model_id = model_id
        self.device = "cuda" if device == "auto" and torch.cuda.is_available() else ("cpu" if device == "auto" else device)
        dtype = torch.float16 if self.device == "cuda" else torch.float32
        self.dtype = dtype
        self.processor = WhisperProcessor.from_pretrained(model_id)
        self.model = WhisperForConditionalGeneration.from_pretrained(model_id, torch_dtype=dtype).to(self.device).eval()

    def transcribe(self, audio: np.ndarray, language: str) -> str:
        feats = self.processor(audio, sampling_rate=16_000, return_tensors="pt").input_features
        with self.torch.inference_mode():
            ids = self.model.generate(
                feats.to(self.device, self.dtype), language=language, task="transcribe", max_new_tokens=120
            )
        return self.processor.batch_decode(ids, skip_special_tokens=True)[0].strip()


def read_wav_pcm16(raw: bytes) -> np.ndarray:
    with wave.open(io.BytesIO(raw), "rb") as w:
        if w.getnchannels() != 1 or w.getsampwidth() != 2 or w.getframerate() != 16_000:
            raise ValueError("expected mono 16-bit 16 kHz WAV")
        frames = w.readframes(w.getnframes())
    return np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0


def make_handler(rec: Recogniser):
    class Handler(BaseHTTPRequestHandler):
        server_version = "LMLAsrDev/0.1"

        def _cors(self) -> None:
            origin = self.headers.get("Origin", "")
            if LOCAL_ORIGIN.match(origin):
                self.send_header("Access-Control-Allow-Origin", origin)
                self.send_header("Vary", "Origin")
                self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
                self.send_header("Access-Control-Allow-Headers", "Content-Type")

        def _json(self, code: int, payload: dict) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self._cors()
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self) -> None:  # noqa: N802
            self.send_response(204)
            self._cors()
            self.end_headers()

        def do_GET(self) -> None:  # noqa: N802
            if urlparse(self.path).path == "/health":
                self._json(200, {"ok": True, "model": rec.model_id, "device": rec.device})
            else:
                self._json(404, {"error": "not found"})

        def do_POST(self) -> None:  # noqa: N802
            url = urlparse(self.path)
            if url.path != "/transcribe":
                return self._json(404, {"error": "not found"})
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > MAX_BODY:
                return self._json(413, {"error": "body missing or too large"})
            lang = parse_qs(url.query).get("lang", ["ms"])[0]
            if lang not in ("ms", "en"):
                return self._json(400, {"error": "lang must be ms or en"})
            try:
                audio = read_wav_pcm16(self.rfile.read(length))
            except Exception:  # noqa: BLE001 - report generically, never echo content
                return self._json(400, {"error": "expected mono 16-bit 16 kHz WAV"})
            t0 = time.perf_counter()
            text = rec.transcribe(audio, lang)
            self._json(
                200,
                {
                    "text": text,
                    "model": rec.model_id,
                    "audio_seconds": round(len(audio) / 16_000, 2),
                    "infer_ms": round((time.perf_counter() - t0) * 1000),
                },
            )

        def log_message(self, fmt: str, *args) -> None:  # request line only; never bodies
            print(f"[asr] {self.address_string()} {fmt % args}")

    return Handler


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", default="mesolitica/malaysian-whisper-base")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--device", choices=["auto", "cpu", "cuda"], default="auto")
    args = ap.parse_args()
    print(f"[asr] loading {args.model} ...", flush=True)
    rec = Recogniser(args.model, args.device)
    print(f"[asr] ready on http://{args.host}:{args.port} ({rec.device})", flush=True)
    HTTPServer((args.host, args.port), make_handler(rec)).serve_forever()


if __name__ == "__main__":
    main()
