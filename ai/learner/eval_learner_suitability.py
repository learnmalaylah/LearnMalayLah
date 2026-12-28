#!/usr/bin/env python3
"""Learner-suitability stress tests for Tiny-Malaysian-STT-CTC (same weights/runtime family as the browser build).

HONESTY NOTES (also written into every result file):
  * FLEURS = human *read* speech by (mostly) fluent speakers. It says nothing about foreign beginners.
  * "stress" conditions below are *synthetic degradations of real FLEURS clips* (added noise, gain, speed
    change, inserted silence). They are proxies for conditions learners will meet; they are NOT recordings of
    beginners, accents or real hesitation.
  * The TTS clips are *synthetic speech* (Gemini free-tier TTS): clean, single accent, no learner errors.
    They test short-clip behaviour and word separation only. They are not human data and not accuracy claims.
  * Nothing here measures pronunciation quality.

Usage: python ai/learner/eval_learner_suitability.py [--fleurs /tmp/clips] [--synth /tmp/synth]
"""
import argparse, json, os, sys, time
import numpy as np
import soundfile as sf

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from ai.asr.metrics import cer_stats, corpus_rate, normalize_text, wer_stats  # noqa: E402

import sherpa_onnx  # noqa: E402

MODEL_DIR = os.path.expanduser("~/.cache/lml-ai/tiny-ctc")
rng = np.random.default_rng(1234)  # fixed seed -> reproducible degradations


def recognizer():
    return sherpa_onnx.OfflineRecognizer.from_zipformer_ctc(
        model=f"{MODEL_DIR}/model.int8.onnx", tokens=f"{MODEL_DIR}/tokens.txt",
        num_threads=2, sample_rate=16000, feature_dim=80)


def transcribe(rec, samples, rate):
    s = rec.create_stream()
    s.accept_waveform(rate, samples.astype(np.float32))
    rec.decode_stream(s)
    return s.result.text


def load(path):
    x, r = sf.read(path, dtype="float32", always_2d=True)
    return x[:, 0], r


def add_noise(x, snr_db):
    p = np.mean(x ** 2) + 1e-12
    n = rng.standard_normal(len(x)).astype(np.float32)
    n *= np.sqrt(p / (10 ** (snr_db / 10)) / (np.mean(n ** 2) + 1e-12))
    return np.clip(x + n, -1, 1)


def add_babble_like(x, snr_db):
    """Speech-shaped noise: white noise low-passed (~ -6 dB/oct) and amplitude-modulated at ~4 Hz."""
    n = rng.standard_normal(len(x)).astype(np.float32)
    f = np.fft.rfft(n)
    freqs = np.fft.rfftfreq(len(n), 1 / 16000)
    f /= np.sqrt(np.maximum(freqs, 100) / 100)
    n = np.fft.irfft(f, len(n)).astype(np.float32)
    n *= 0.6 + 0.4 * np.sin(2 * np.pi * 4 * np.arange(len(n)) / 16000)
    p = np.mean(x ** 2) + 1e-12
    n *= np.sqrt(p / (10 ** (snr_db / 10)) / (np.mean(n ** 2) + 1e-12))
    return np.clip(x + n, -1, 1)


def change_speed(x, factor):
    """Naive resample (changes pitch as well). Crude proxy for slower/faster speakers."""
    idx = np.arange(0, len(x), factor)
    return np.interp(idx, np.arange(len(x)), x).astype(np.float32)


def insert_pause(x, rate, seconds=1.2):
    """Insert silence at the quietest point in the middle third (proxy for a mid-utterance pause)."""
    a, b = len(x) // 3, 2 * len(x) // 3
    win = int(0.05 * rate)
    energies = [np.mean(x[i:i + win] ** 2) for i in range(a, b - win, win)]
    cut = a + int(np.argmin(energies)) * win
    return np.concatenate([x[:cut], np.zeros(int(seconds * rate), np.float32), x[cut:]])


def score(rows):
    w = [wer_stats(r["reference"], r["hypothesis"]) for r in rows]
    c = [cer_stats(r["reference"], r["hypothesis"]) for r in rows]
    exact = sum(normalize_text(r["reference"]) == normalize_text(r["hypothesis"]) for r in rows)
    empty = sum(1 for r in rows if not r["hypothesis"].strip())
    return {"n": len(rows), "wer": round(corpus_rate(w), 4), "cer": round(corpus_rate(c), 4),
            "exact_match": f"{exact}/{len(rows)}", "empty_outputs": empty}


def run_fleurs_stress(rec, clips):
    meta = json.load(open(f"{clips}/meta.json"))
    base = []
    for m in meta:
        x, r = load(f"{clips}/{m['id']}.wav")
        base.append((m, x, r))
    conditions = {
        "clean": lambda x, r: x,
        "white noise 20 dB SNR": lambda x, r: add_noise(x, 20),
        "white noise 10 dB SNR": lambda x, r: add_noise(x, 10),
        "white noise 5 dB SNR": lambda x, r: add_noise(x, 5),
        "speech-shaped noise 10 dB SNR": lambda x, r: add_babble_like(x, 10),
        "speech-shaped noise 0 dB SNR": lambda x, r: add_babble_like(x, 0),
        "quiet mic (gain -30 dB)": lambda x, r: x * 10 ** (-30 / 20),
        "very quiet mic (gain -40 dB)": lambda x, r: x * 10 ** (-40 / 20),
        "slower speaker (resample x1.25 longer)": lambda x, r: change_speed(x, 0.8),
        "faster speaker (resample x1.25 shorter)": lambda x, r: change_speed(x, 1.25),
        "mid-utterance pause 1.2 s": lambda x, r: insert_pause(x, r),
    }
    out = {}
    for name, fn in conditions.items():
        rows = []
        for m, x, r in base:
            y = fn(x, r)
            rows.append({"reference": m["reference"], "hypothesis": transcribe(rec, y, r)})
        out[name] = score(rows)
        print(f"  {name:44s} WER {out[name]['wer']:.3f}  empty {out[name]['empty_outputs']}")
    return out


PAIRS = [("buku", "buka"), ("dua", "dia"), ("sudah", "susah"), ("kita", "kata"), ("tahu", "tahun"),
         ("beli", "bila"), ("bawa", "bawah")]


def run_synth(rec, synth):
    meta = json.load(open(f"{synth}/meta.json"))
    rows = []
    for m in meta:
        x, r = load(f"{synth}/{m['id']}.wav")
        t0 = time.time()
        hyp = transcribe(rec, x, r)
        rows.append({**m, "hypothesis": hyp, "ms": round((time.time() - t0) * 1000)})
    words = [r for r in rows if r["kind"] == "word"]
    phrases = [r for r in rows if r["kind"] == "phrase"]
    res = {"words": score(words), "phrases": score(phrases)}
    # Similar-sounding words: how often is the intended word recovered, and what does it become?
    pair_rows = []
    for a, b in PAIRS:
        for w, other in ((a, b), (b, a)):
            for r in (x for x in words if x["reference"] == w):
                h = normalize_text(r["hypothesis"])
                pair_rows.append({"intended": w, "similar_word": other, "voice": r["voice"], "heard": h,
                                  "correct": h == w, "became_similar_word": h == other})
    res["similar_word_pairs"] = {
        "n": len(pair_rows),
        "intended_word_recovered": sum(p["correct"] for p in pair_rows),
        "became_the_similar_word": sum(p["became_similar_word"] for p in pair_rows),
        "details": pair_rows,
    }
    res["rows"] = rows
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fleurs", default="/tmp/clips")
    ap.add_argument("--synth", default="/tmp/synth")
    ap.add_argument("--out", default="ai/results/learner-suitability.json")
    a = ap.parse_args()
    rec = recognizer()
    report = {
        "model": "Scicom-intl/Tiny-Malaysian-STT-CTC @27624c2 (int8), sherpa-onnx native, 2 threads",
        "honesty": [
            "FLEURS is fluent adult read speech; no foreign beginners.",
            "Stress conditions are synthetic degradations of real FLEURS clips, not recordings of beginners/accents/hesitation.",
            "TTS clips are synthetic speech (Gemini free tier), clean and single-accent; not human data.",
            "No pronunciation scoring is performed or implied.",
        ],
    }
    print("FLEURS stress (40 clips):")
    report["fleurs_stress"] = run_fleurs_stress(rec, a.fleurs)
    if os.path.exists(f"{a.synth}/meta.json"):
        print("Synthetic short prompts:")
        report["synthetic_short_prompts"] = run_synth(rec, a.synth)
        s = report["synthetic_short_prompts"]
        print("  words", s["words"], "\n  phrases", s["phrases"], "\n  pairs", {k: v for k, v in s["similar_word_pairs"].items() if k != "details"})
    json.dump(report, open(a.out, "w"), indent=1, ensure_ascii=False)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
