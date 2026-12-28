#!/usr/bin/env python3
"""Synthesise SHORT Malay test prompts with Gemini free-tier TTS (AED 0).

IMPORTANT: this is SYNTHETIC, clean, single-accent speech. It is NOT human learner speech and must
never be reported as learner accuracy. It only answers engineering questions: does the recogniser
return anything sensible for one-word / short clips, and does it separate similar words?

Needs $GEMINI_API_KEY (injected by the sandbox; never printed). Output: /tmp/synth/<id>.wav + meta.json
"""
import base64, json, os, sys, time, urllib.request, wave

OUT = "/tmp/synth"
MODEL = os.environ.get("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")
VOICES = ["Aoede", "Charon"]
WORDS = ["terima kasih", "selamat pagi", "apa khabar", "saya", "makan", "minum", "air", "nasi",
         "buku", "buka", "dua", "dia", "sudah", "susah", "kita", "kata", "tahu", "tahun",
         "beli", "bila", "bawa", "bawah", "satu", "tiga", "rumah", "sakit", "tolong", "maaf"]
PHRASES = ["Saya mahu makan nasi", "Berapa harganya", "Di mana tandas", "Saya tidak faham",
           "Boleh cakap perlahan sikit", "Terima kasih banyak banyak"]


def synth(text, voice):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
    body = {
        "contents": [{"role": "user", "parts": [{"text": f"Say clearly in Malaysian Malay (ms-MY): {text}"}]}],
        "generationConfig": {"responseModalities": ["AUDIO"],
                             "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}},
    }
    key = os.environ.get("GEMINI_API_KEY_RAW") or os.environ["GEMINI_API_KEY"]
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "x-goog-api-key": key})
    with urllib.request.urlopen(req, timeout=90) as r:
        j = json.load(r)
    part = next(p for p in j["candidates"][0]["content"]["parts"] if "inlineData" in p)
    return base64.b64decode(part["inlineData"]["data"])


def main():
    os.makedirs(OUT, exist_ok=True)
    meta_path = f"{OUT}/meta.json"
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else []
    done = {m["id"] for m in meta}
    items = [(w, "word") for w in WORDS] + [(p, "phrase") for p in PHRASES]
    for text, kind in items:
        for v in VOICES:
            cid = f"{kind}-{text.lower().replace(' ', '_')}-{v}"
            if cid in done:
                continue
            for attempt in range(4):
                try:
                    pcm = synth(text, v)
                    break
                except Exception as e:  # rate limit etc.
                    code = getattr(e, "code", "?")
                    print(f"retry {cid} ({code})", file=sys.stderr)
                    time.sleep(8 * (attempt + 1))
            else:
                print(f"giving up on {cid}", file=sys.stderr)
                continue
            with wave.open(f"{OUT}/{cid}.wav", "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
            meta.append({"id": cid, "reference": text.lower(), "kind": kind, "voice": v,
                         "audio_s": round(len(pcm) / 2 / 24000, 2)})
            json.dump(meta, open(meta_path, "w"), indent=1)
            time.sleep(1.5)
    print(f"{len(meta)} clips in {OUT}")


if __name__ == "__main__":
    main()
