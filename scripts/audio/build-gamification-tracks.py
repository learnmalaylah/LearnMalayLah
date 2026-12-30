#!/usr/bin/env python3
"""
Synthesizes 100% original upbeat musical flourishes + synchronized heart/streak/achievement SFX
and mixes them with the generated Kore/Aoede voice-overs into lightweight MP3 tracks
under `public/audio/gamification/`.

Zero copyrighted audio, zero paid APIs, AED 0.
"""
import math
import random
import struct
import subprocess
import wave
from pathlib import Path

SR = 44100
REPO = Path("/home/antigravity/learnmalaylah/LearnMalayLah")
VO_DIR = Path("/tmp/lml-gamif-vo")
TMP_DIR = Path("/tmp/lml-gamif-mix")
OUT_DIR = REPO / "public/audio/gamification"
TMP_DIR.mkdir(parents=True, exist_ok=True)
OUT_DIR.mkdir(parents=True, exist_ok=True)

NOTE = {
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77,
    "C6": 1046.50, "D6": 1174.66, "E6": 1318.51, "G6": 1567.98,
}


def make_buf(duration_sec):
    return [0.0] * int(SR * duration_sec)


def add_marimba(buf, t_start, freq, dur=0.28, amp=0.22):
    i0 = int(t_start * SR)
    n = int(dur * SR)
    n_tot = len(buf)
    for k in range(n):
        idx = i0 + k
        if idx >= n_tot:
            break
        t = k / SR
        env = (1.0 - math.exp(-t * 150.0)) * math.exp(-t * (7.2 / max(0.18, dur)))
        s = (
            math.sin(2 * math.pi * freq * t)
            + 0.28 * math.sin(2 * math.pi * freq * 2.0 * t) * math.exp(-t * 18.0)
            + 0.14 * math.sin(2 * math.pi * freq * 4.0 * t) * math.exp(-t * 42.0)
        )
        buf[idx] += s * env * amp


def add_pad(buf, t_start, notes, dur=1.2, amp=0.065):
    i0 = int(t_start * SR)
    n = int(dur * SR)
    n_tot = len(buf)
    freqs = [NOTE[nm] for nm in notes]
    for k in range(n):
        idx = i0 + k
        if idx >= n_tot:
            break
        t = k / SR
        atk = min(1.0, t / 0.08)
        rel = min(1.0, max(0.0, (dur - t) / 0.22))
        env = atk * rel
        s = 0.0
        for f in freqs:
            s += math.sin(2 * math.pi * f * t) + 0.18 * math.sin(2 * math.pi * f * 2.0 * t)
        buf[idx] += (s / len(freqs)) * env * amp


def add_chime(buf, t_start, freqs, step=0.055, dur=0.48, amp=0.22):
    n_tot = len(buf)
    for j, f in enumerate(freqs):
        i0 = int((t_start + j * step) * SR)
        n = int(dur * SR)
        for k in range(n):
            idx = i0 + k
            if idx >= n_tot:
                break
            t = k / SR
            env = (1.0 - math.exp(-t * 240.0)) * math.exp(-t * 6.8)
            s = (
                math.sin(2 * math.pi * f * t)
                + 0.32 * math.sin(2 * math.pi * f * 2.0 * t) * math.exp(-t * 14.0)
                + 0.16 * math.sin(2 * math.pi * f * 3.0 * t) * math.exp(-t * 24.0)
            )
            buf[idx] += s * env * amp


def add_whoosh(buf, t_start, dur=0.26, amp=0.14, seed=7):
    rng = random.Random(seed)
    i0 = int(t_start * SR)
    n = int(dur * SR)
    n_tot = len(buf)
    lp = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= n_tot:
            break
        u = k / max(1, n)
        env = math.sin(math.pi * u) ** 1.4
        alpha = 0.06 + 0.28 * u
        lp += alpha * (rng.uniform(-1.0, 1.0) - lp)
        buf[idx] += lp * env * amp


def add_pop(buf, t_start, f0=420.0, f1=980.0, dur=0.11, amp=0.26):
    i0 = int(t_start * SR)
    n = int(dur * SR)
    n_tot = len(buf)
    phase = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= n_tot:
            break
        u = k / max(1, n)
        f = f0 + (f1 - f0) * (u ** 0.7)
        phase += 2 * math.pi * f / SR
        env = (1.0 - math.exp(-u * 14.0)) * math.exp(-u * 4.5)
        buf[idx] += math.sin(phase) * env * amp


def add_sparkle(buf, t_start, count=5, amp=0.13):
    freqs = [NOTE["E6"], NOTE["G6"], NOTE["D6"], NOTE["C6"], NOTE["G6"]]
    for i in range(count):
        add_chime(buf, t_start + i * 0.065, [freqs[i % len(freqs)]], dur=0.22, amp=amp)


def load_vo(clip_id):
    p = VO_DIR / f"{clip_id}.wav"
    if not p.exists():
        return []
    with wave.open(str(p), "rb") as w:
        n = w.getnframes()
        raw = w.readframes(n)
        vals = struct.unpack(f"<{n}h", raw)
        return [v / 32768.0 for v in vals]


def mix_with_vo(bed, vo, vo_start_sec, vo_gain=0.95, duck_level=0.38):
    out = list(bed)
    n_tot = len(out)
    i0 = int(vo_start_sec * SR)
    vo_len = len(vo)
    fade = int(0.08 * SR)
    if vo_len > 0:
        for k in range(n_tot):
            if i0 - fade <= k <= i0 + vo_len + fade:
                if k < i0:
                    u = (k - (i0 - fade)) / max(1, fade)
                    g = 1.0 - (1.0 - duck_level) * u
                elif k > i0 + vo_len:
                    u = (k - (i0 + vo_len)) / max(1, fade)
                    g = duck_level + (1.0 - duck_level) * u
                else:
                    g = duck_level
                out[k] *= g
        for k, s in enumerate(vo):
            idx = i0 + k
            if 0 <= idx < n_tot:
                out[idx] += s * vo_gain

    # Soft limiter & gentle fade-out at end
    fade_end = int(0.08 * SR)
    for k in range(fade_end):
        idx = n_tot - 1 - k
        if idx >= 0:
            out[idx] *= k / max(1, fade_end)
    peak = max((abs(x) for x in out), default=1.0)
    scale = 0.92 / max(peak, 0.92)
    return [math.tanh(x * scale * 1.08) * 0.94 for x in out]


def write_mp3(clip_id, samples):
    wav_path = TMP_DIR / f"{clip_id}.wav"
    mp3_path = OUT_DIR / f"{clip_id}.mp3"
    pcm = bytearray()
    for x in samples:
        v = max(-32767, min(32767, int(x * 32767)))
        pcm.extend(struct.pack("<h", v))
    with wave.open(str(wav_path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(pcm))
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(wav_path), "-codec:a", "libmp3lame", "-b:a", "64k", "-ac", "1", str(mp3_path)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    size_kb = mp3_path.stat().st_size / 1024
    print(f"  [ok] {mp3_path.name} ({len(samples)/SR:.2f}s, {size_kb:.1f} KB)")


def build_streak_track(clip_id, is_milestone=False):
    vo = load_vo(clip_id)
    vo_dur = len(vo) / SR
    dur = max(3.6 if is_milestone else 2.9, vo_dur + 1.15)
    bed = make_buf(dur)
    add_whoosh(bed, 0.02, 0.24, 0.14)
    add_pop(bed, 0.14, 340, 880, 0.12, 0.22)
    add_pad(bed, 0.08, ["C4", "E4", "G4", "C5"], dur - 0.15, 0.07)
    mel = (
        [("C5", 0.15), ("E5", 0.30), ("G5", 0.45), ("C6", 0.62), ("D6", 0.80), ("E6", 0.96)]
        if is_milestone
        else [("C5", 0.16), ("E5", 0.32), ("G5", 0.48), ("C6", 0.65)]
    )
    for nm, t in mel:
        add_marimba(bed, t, NOTE[nm], 0.32, 0.22)
    add_sparkle(bed, 0.42, 6 if is_milestone else 4, 0.13)
    if is_milestone:
        add_chime(bed, dur - 0.72, [NOTE["C5"], NOTE["E5"], NOTE["G5"], NOTE["C6"]], 0.06, 0.6, 0.20)
    else:
        add_chime(bed, dur - 0.55, [NOTE["G5"], NOTE["C6"]], 0.06, 0.45, 0.18)
    mixed = mix_with_vo(bed, vo, 0.55 if is_milestone else 0.42)
    write_mp3(clip_id, mixed)


def build_heart_ad_reward():
    vo = load_vo("heart-ad-reward")
    dur = max(3.0, len(vo) / SR + 1.05)
    bed = make_buf(dur)
    add_pad(bed, 0.05, ["F4", "A4", "C5"], dur - 0.12, 0.065)
    # 3 ascending heart-catch chimes
    add_chime(bed, 0.10, [NOTE["F5"], NOTE["A5"]], 0.04, 0.32, 0.22)
    add_chime(bed, 0.34, [NOTE["G5"], NOTE["B5"]], 0.04, 0.32, 0.22)
    add_chime(bed, 0.58, [NOTE["A5"], NOTE["C6"]], 0.04, 0.42, 0.25)
    add_sparkle(bed, 0.72, 4, 0.12)
    add_marimba(bed, dur - 0.48, NOTE["C6"], 0.35, 0.20)
    mixed = mix_with_vo(bed, vo, 0.68)
    write_mp3("heart-ad-reward", mixed)


def build_heart_free_gift():
    vo = load_vo("heart-free-gift")
    dur = max(2.6, len(vo) / SR + 1.0)
    bed = make_buf(dur)
    add_pad(bed, 0.06, ["G4", "B4", "D5"], dur - 0.12, 0.065)
    # Gift lid pop + 2 hearts flying out
    add_pop(bed, 0.12, 320, 920, 0.13, 0.26)
    add_chime(bed, 0.28, [NOTE["G5"], NOTE["B5"]], 0.05, 0.35, 0.23)
    add_chime(bed, 0.48, [NOTE["D6"]], 0.04, 0.40, 0.24)
    add_sparkle(bed, 0.55, 4, 0.12)
    mixed = mix_with_vo(bed, vo, 0.56)
    write_mp3("heart-free-gift", mixed)


def build_heart_combo(clip_id):
    vo = load_vo(clip_id)
    dur = max(1.65, len(vo) / SR + 0.55)
    bed = make_buf(dur)
    add_pop(bed, 0.04, 480, 1020, 0.09, 0.20)
    add_chime(bed, 0.12, [NOTE["E5"], NOTE["G5"], NOTE["C6"]], 0.045, 0.36, 0.22)
    mixed = mix_with_vo(bed, vo, 0.28, vo_gain=0.98, duck_level=0.35)
    write_mp3(clip_id, mixed)


def build_unit_or_chapter(clip_id, is_chapter=False):
    vo = load_vo(clip_id)
    dur = max(4.1 if is_chapter else 3.3, len(vo) / SR + 1.25)
    bed = make_buf(dur)
    add_pad(bed, 0.05, ["C4", "E4", "G4", "B4"], dur - 0.15, 0.075)
    notes = (
        [("C5", 0.10), ("D5", 0.24), ("E5", 0.38), ("G5", 0.52), ("A5", 0.66), ("C6", 0.82), ("E6", 0.98)]
        if is_chapter
        else [("C5", 0.12), ("E5", 0.26), ("G5", 0.40), ("A5", 0.54), ("C6", 0.70)]
    )
    for nm, t in notes:
        add_marimba(bed, t, NOTE[nm], 0.36, 0.23)
    add_sparkle(bed, 0.65, 7 if is_chapter else 5, 0.13)
    add_chime(bed, dur - 0.65, [NOTE["C5"], NOTE["E5"], NOTE["G5"], NOTE["C6"]], 0.055, 0.58, 0.22)
    mixed = mix_with_vo(bed, vo, 0.62 if is_chapter else 0.50)
    write_mp3(clip_id, mixed)


def add_stamp_thump(buf, t_start, amp=0.34):
    """Tactile passport-stamp impact thump (low pitch drop + crisp paper tap)."""
    i0 = int(t_start * SR)
    n = int(0.16 * SR)
    n_tot = len(buf)
    phase = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= n_tot:
            break
        u = k / max(1, n)
        f = 165.0 - 110.0 * (u ** 0.55)
        phase += 2 * math.pi * f / SR
        env = (1.0 - math.exp(-u * 60.0)) * math.exp(-u * 9.5)
        buf[idx] += math.sin(phase) * env * amp


def build_lesson_complete():
    vo = load_vo("lesson-complete")
    dur = max(2.8, len(vo) / SR + 1.0)
    bed = make_buf(dur)
    add_pad(bed, 0.05, ["C4", "E4", "G4"], dur - 0.14, 0.068)
    for nm, t in [("C5", 0.08), ("E5", 0.21), ("G5", 0.34), ("C6", 0.48)]:
        add_marimba(bed, t, NOTE[nm], 0.30, 0.22)
    add_sparkle(bed, 0.52, 4, 0.12)
    add_chime(bed, dur - 0.52, [NOTE["G5"], NOTE["C6"]], 0.05, 0.42, 0.18)
    mixed = mix_with_vo(bed, vo, 0.44)
    write_mp3("lesson-complete", mixed)


def build_lesson_perfect():
    vo = load_vo("lesson-perfect")
    dur = max(3.3, len(vo) / SR + 1.15)
    bed = make_buf(dur)
    add_whoosh(bed, 0.02, 0.20, 0.12, seed=19)
    add_pad(bed, 0.06, ["D4", "F4", "A4", "D5"], dur - 0.14, 0.072)
    for nm, t in [("D5", 0.10), ("F5", 0.22), ("A5", 0.34), ("D6", 0.48), ("E6", 0.62), ("G6", 0.76)]:
        add_marimba(bed, t, NOTE[nm], 0.34, 0.23)
    add_sparkle(bed, 0.46, 7, 0.14)
    add_chime(bed, dur - 0.68, [NOTE["D5"], NOTE["A5"], NOTE["D6"]], 0.055, 0.56, 0.22)
    mixed = mix_with_vo(bed, vo, 0.56)
    write_mp3("lesson-perfect", mixed)


def build_streak_legend():
    vo = load_vo("streak-legend")
    dur = max(3.9, len(vo) / SR + 1.3)
    bed = make_buf(dur)
    add_whoosh(bed, 0.02, 0.28, 0.15, seed=31)
    add_pop(bed, 0.16, 300, 960, 0.14, 0.24)
    add_pad(bed, 0.08, ["C4", "G4", "C5", "E5"], dur - 0.15, 0.08)
    for nm, t in [
        ("C5", 0.14), ("E5", 0.27), ("G5", 0.40), ("B5", 0.53),
        ("C6", 0.66), ("D6", 0.80), ("E6", 0.94), ("G6", 1.08),
    ]:
        add_marimba(bed, t, NOTE[nm], 0.36, 0.24)
    add_sparkle(bed, 0.60, 8, 0.14)
    add_chime(bed, dur - 0.78, [NOTE["C5"], NOTE["E5"], NOTE["G5"], NOTE["C6"], NOTE["E6"]], 0.055, 0.68, 0.22)
    mixed = mix_with_vo(bed, vo, 0.64)
    write_mp3("streak-legend", mixed)


def build_speaking_milestone():
    vo = load_vo("speaking-milestone")
    dur = max(3.0, len(vo) / SR + 1.05)
    bed = make_buf(dur)
    add_pad(bed, 0.05, ["F4", "A4", "C5", "E5"], dur - 0.14, 0.068)
    add_pop(bed, 0.10, 380, 840, 0.11, 0.20)
    for nm, t in [("F5", 0.16), ("A5", 0.30), ("C6", 0.44), ("E6", 0.60)]:
        add_marimba(bed, t, NOTE[nm], 0.32, 0.22)
    add_sparkle(bed, 0.50, 5, 0.13)
    add_chime(bed, dur - 0.55, [NOTE["A5"], NOTE["C6"]], 0.05, 0.46, 0.19)
    mixed = mix_with_vo(bed, vo, 0.48)
    write_mp3("speaking-milestone", mixed)


def build_achievement_unlock():
    vo = load_vo("achievement-unlock")
    dur = max(2.9, len(vo) / SR + 1.05)
    bed = make_buf(dur)
    add_pad(bed, 0.05, ["G4", "B4", "D5"], dur - 0.14, 0.07)
    for nm, t in [("G5", 0.10), ("B5", 0.24), ("D6", 0.38), ("G6", 0.54)]:
        add_marimba(bed, t, NOTE[nm], 0.34, 0.23)
    add_sparkle(bed, 0.45, 6, 0.13)
    add_chime(bed, dur - 0.56, [NOTE["G5"], NOTE["B5"], NOTE["D6"]], 0.05, 0.48, 0.20)
    mixed = mix_with_vo(bed, vo, 0.48)
    write_mp3("achievement-unlock", mixed)


def build_passport_stamp():
    vo = load_vo("passport-stamp")
    dur = max(3.4, len(vo) / SR + 1.2)
    bed = make_buf(dur)
    add_whoosh(bed, 0.04, 0.22, 0.14, seed=42)
    add_stamp_thump(bed, 0.26, 0.36)
    add_pad(bed, 0.18, ["C4", "E4", "G4", "A4"], dur - 0.22, 0.07)
    for nm, t in [("E5", 0.36), ("G5", 0.50), ("A5", 0.64), ("C6", 0.78), ("E6", 0.94)]:
        add_marimba(bed, t, NOTE[nm], 0.34, 0.23)
    add_sparkle(bed, 0.54, 6, 0.13)
    add_chime(bed, dur - 0.62, [NOTE["C5"], NOTE["G5"], NOTE["C6"]], 0.055, 0.54, 0.21)
    mixed = mix_with_vo(bed, vo, 0.60)
    write_mp3("passport-stamp", mixed)


if __name__ == "__main__":
    print("Building gamification celebration MP3 tracks (V3)...")
    build_streak_track("streak-hebat", is_milestone=False)
    build_streak_track("streak-syabas", is_milestone=False)
    build_streak_track("streak-milestone", is_milestone=True)
    build_heart_ad_reward()
    build_heart_free_gift()
    build_heart_combo("heart-combo-bagus")
    build_heart_combo("heart-combo-hebat")
    build_heart_combo("heart-combo-great")
    build_unit_or_chapter("unit-complete", is_chapter=False)
    build_unit_or_chapter("chapter-complete", is_chapter=True)
    build_lesson_complete()
    build_lesson_perfect()
    build_streak_legend()
    build_speaking_milestone()
    build_achievement_unlock()
    build_passport_stamp()
    print("All 16 gamification audio tracks built successfully!")

