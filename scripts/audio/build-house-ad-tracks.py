#!/usr/bin/env python3
"""
Synthesizes 100% original upbeat background music + synchronized cartoon sound effects
and mixes them with the generated Aoede voice-over narrations into lightweight 5.0-second
MP3 tracks under `public/audio/ads/`.

Zero copyrighted audio, zero paid APIs, AED 0.
"""
import math
import os
import random
import struct
import subprocess
import wave
from pathlib import Path

SR = 44100
DURATION = 5.0
N_SAMPLES = int(SR * DURATION)

REPO = Path("/home/antigravity/learnmalaylah/LearnMalayLah")
VO_DIR = Path("/tmp/lml-ad-vo")
TMP_DIR = Path("/tmp/lml-ad-mix")
OUT_DIR = REPO / "public/audio/ads"
TMP_DIR.mkdir(parents=True, exist_ok=True)
OUT_DIR.mkdir(parents=True, exist_ok=True)

NOTE_FREQ = {
    "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77,
    "C6": 1046.50, "D6": 1174.66, "E6": 1318.51, "G6": 1567.98,
}


def make_buf():
    return [0.0] * N_SAMPLES


def add_marimba(buf, t_start, freq, dur=0.28, amp=0.22):
    i0 = int(t_start * SR)
    n = int(dur * SR)
    for k in range(n):
        idx = i0 + k
        if idx >= N_SAMPLES:
            break
        t = k / SR
        env = (1.0 - math.exp(-t * 140.0)) * math.exp(-t * (7.5 / max(0.18, dur)))
        # Fundamental + warm woody 4th harmonic transient
        s = (
            math.sin(2 * math.pi * freq * t)
            + 0.28 * math.sin(2 * math.pi * freq * 2.0 * t) * math.exp(-t * 18.0)
            + 0.14 * math.sin(2 * math.pi * freq * 4.0 * t) * math.exp(-t * 42.0)
        )
        buf[idx] += s * env * amp


def add_pad_chord(buf, t_start, notes, dur=1.2, amp=0.075):
    i0 = int(t_start * SR)
    n = int(dur * SR)
    freqs = [NOTE_FREQ[nm] for nm in notes]
    for k in range(n):
        idx = i0 + k
        if idx >= N_SAMPLES:
            break
        t = k / SR
        atk = min(1.0, t / 0.08)
        rel = min(1.0, max(0.0, (dur - t) / 0.18))
        env = atk * rel
        s = 0.0
        for f in freqs:
            s += math.sin(2 * math.pi * f * t) + 0.18 * math.sin(2 * math.pi * f * 2.0 * t)
        buf[idx] += (s / len(freqs)) * env * amp


def add_kick(buf, t_start, amp=0.24):
    i0 = int(t_start * SR)
    n = int(0.14 * SR)
    phase = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= N_SAMPLES:
            break
        t = k / SR
        f = 52.0 + 110.0 * math.exp(-t * 36.0)
        phase += 2 * math.pi * f / SR
        env = math.exp(-t * 24.0)
        buf[idx] += math.sin(phase) * env * amp


def add_shaker(buf, t_start, amp=0.055, seed=1):
    rng = random.Random(seed)
    i0 = int(t_start * SR)
    n = int(0.055 * SR)
    prev = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= N_SAMPLES:
            break
        t = k / SR
        env = math.exp(-t * 55.0)
        w = rng.uniform(-1.0, 1.0)
        hp = w - prev * 0.72
        prev = w
        buf[idx] += hp * env * amp


def add_bell_chime(buf, t_start, freqs, dur=0.55, amp=0.24):
    for j, f in enumerate(freqs):
        t0 = t_start + j * 0.055
        i0 = int(t0 * SR)
        n = int(dur * SR)
        for k in range(n):
            idx = i0 + k
            if idx >= N_SAMPLES:
                break
            t = k / SR
            env = (1.0 - math.exp(-t * 220.0)) * math.exp(-t * 6.5)
            s = (
                math.sin(2 * math.pi * f * t)
                + 0.35 * math.sin(2 * math.pi * f * 2.0 * t) * math.exp(-t * 10.0)
                + 0.16 * math.sin(2 * math.pi * f * 3.0 * t) * math.exp(-t * 16.0)
            )
            buf[idx] += s * env * amp


def add_bubble_pop(buf, t_start, f0=320.0, f1=760.0, dur=0.11, amp=0.25):
    i0 = int(t_start * SR)
    n = int(dur * SR)
    phase = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= N_SAMPLES:
            break
        t = k / SR
        p = t / dur
        f = f0 + (f1 - f0) * (p ** 1.4)
        phase += 2 * math.pi * f / SR
        env = math.sin(math.pi * p) ** 0.7
        buf[idx] += math.sin(phase) * env * amp


def add_whoosh(buf, t_start, dur=0.35, amp=0.11, seed=7):
    rng = random.Random(seed)
    i0 = int(t_start * SR)
    n = int(dur * SR)
    lp = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= N_SAMPLES:
            break
        t = k / SR
        p = t / dur
        env = math.sin(math.pi * p)
        alpha = 0.05 + 0.25 * env
        w = rng.uniform(-1.0, 1.0)
        lp = lp + alpha * (w - lp)
        buf[idx] += lp * env * amp


def apply_vo_ducking(buf, vo_start, vo_dur, duck_level=0.36):
    fade = 0.18
    t_in0 = max(0.0, vo_start - fade)
    t_out1 = min(DURATION, vo_start + vo_dur + fade)
    for idx in range(N_SAMPLES):
        t = idx / SR
        gain = 1.0
        if t_in0 <= t < vo_start:
            p = (t - t_in0) / max(0.001, vo_start - t_in0)
            gain = 1.0 - (1.0 - duck_level) * p
        elif vo_start <= t <= vo_start + vo_dur:
            gain = duck_level
        elif vo_start + vo_dur < t <= t_out1:
            p = (t - (vo_start + vo_dur)) / max(0.001, t_out1 - (vo_start + vo_dur))
            gain = duck_level + (1.0 - duck_level) * p
        # Gentle tail fade-out on final 0.25s
        if t > DURATION - 0.25:
            gain *= max(0.0, (DURATION - t) / 0.25)
        buf[idx] *= gain


def write_wav(path, samples):
    peak = max(1e-6, max(abs(x) for x in samples))
    scale = min(1.0, 0.88 / peak)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray()
        for x in samples:
            val = max(-32767, min(32767, int(x * scale * 32767)))
            frames.extend(struct.pack("<h", val))
        wf.writeframes(bytes(frames))


def build_heart_rescue():
    bed = make_buf()
    sfx = make_buf()
    step = 0.227  # ~132 BPM eighth notes
    # Upbeat F-major / C-major cheerful groove
    add_pad_chord(bed, 0.0, ["F4", "A4", "C5"], 1.35, 0.08)
    add_pad_chord(bed, 1.35, ["G4", "B4", "D5"], 1.35, 0.08)
    add_pad_chord(bed, 2.70, ["A4", "C5", "E5"], 1.1, 0.08)
    add_pad_chord(bed, 3.80, ["C4", "G4", "C5", "E5"], 1.2, 0.11)

    melody = [
        "C5", "E5", "G5", "E5", "A5", "G5", "E5", "D5",
        "D5", "F5", "A5", "G5", "G5", "E5", "C5", "D5",
        "E5", "G5", "A5", "C6", "G5", "C6",
    ]
    for i, nm in enumerate(melody):
        t = i * step
        if t < 4.7:
            add_marimba(bed, t, NOTE_FREQ[nm], 0.26, 0.17)
            if i % 2 == 0:
                add_kick(bed, t, 0.20)
            else:
                add_shaker(bed, t, 0.05, seed=10 + i)

    # Synchronized SFX: running footsteps + 3 ascending heart catches + celebration flourish
    for ft in [0.22, 0.48, 0.74, 0.98]:
        add_bubble_pop(sfx, ft, 190, 290, 0.06, 0.14)
    add_bell_chime(sfx, 1.15, [NOTE_FREQ["E5"], NOTE_FREQ["G5"]], 0.45, 0.28)
    add_bell_chime(sfx, 1.75, [NOTE_FREQ["G5"], NOTE_FREQ["B5"]], 0.45, 0.30)
    add_bell_chime(sfx, 2.30, [NOTE_FREQ["A5"], NOTE_FREQ["C6"], NOTE_FREQ["E6"]], 0.55, 0.32)
    add_bell_chime(sfx, 4.18, [NOTE_FREQ["C5"], NOTE_FREQ["E5"], NOTE_FREQ["G5"], NOTE_FREQ["C6"]], 0.75, 0.30)
    return bed, sfx, 2.45, 1.80


def build_discover_malaysia():
    bed = make_buf()
    sfx = make_buf()
    step = 0.238  # 126 BPM sunlit tropical Malaysian pentatonic groove
    add_pad_chord(bed, 0.0, ["C4", "E4", "G4", "A4"], 1.65, 0.08)
    add_pad_chord(bed, 1.65, ["F4", "A4", "C5", "D5"], 1.65, 0.08)
    add_pad_chord(bed, 3.30, ["G4", "B4", "D5", "G5"], 1.70, 0.10)

    melody = [
        "G4", "A4", "C5", "D5", "E5", "D5", "C5", "A4",
        "C5", "D5", "E5", "G5", "A5", "G5", "E5", "D5",
        "E5", "G5", "A5", "C6", "G5",
    ]
    for i, nm in enumerate(melody):
        t = i * step
        if t < 4.75:
            add_marimba(bed, t, NOTE_FREQ[nm], 0.30, 0.19)
            if i % 2 == 0:
                add_kick(bed, t, 0.18)
            add_shaker(bed, t + 0.11, 0.045, seed=40 + i)

    # Smooth scene camera-pan whooshes + sparkle arrival
    add_whoosh(sfx, 1.48, 0.36, 0.16, seed=101)
    add_whoosh(sfx, 3.12, 0.36, 0.16, seed=102)
    add_bell_chime(sfx, 4.28, [NOTE_FREQ["G5"], NOTE_FREQ["C6"], NOTE_FREQ["E6"]], 0.65, 0.26)
    return bed, sfx, 1.68, 2.69


def build_speak_with_confidence():
    bed = make_buf()
    sfx = make_buf()
    step = 0.242  # 124 BPM: curious gentle opening -> warm confident bloom
    add_pad_chord(bed, 0.0, ["A3", "C4", "E4"], 1.65, 0.07)
    add_pad_chord(bed, 1.65, ["F4", "A4", "C5"], 1.55, 0.085)
    add_pad_chord(bed, 3.20, ["C4", "E4", "G4", "C5"], 1.80, 0.11)

    melody = [
        "E4", "A4", "C5", "B4", "A4", "G4",
        "A4", "C5", "E5", "F5", "E5", "D5",
        "E5", "G5", "C6", "B5", "C6", "E6", "C6", "G5",
    ]
    for i, nm in enumerate(melody):
        t = i * step
        if t < 4.75:
            amp = 0.12 if t < 1.55 else 0.19
            add_marimba(bed, t, NOTE_FREQ[nm], 0.28, amp)
            if t >= 1.55 and i % 2 == 0:
                add_kick(bed, t, 0.18)
            if t >= 1.55:
                add_shaker(bed, t + 0.12, 0.045, seed=80 + i)

    # 3 animated speech bubble pops (shy -> clear -> confident!) + bright success chime
    add_bubble_pop(sfx, 0.65, 280, 520, 0.10, 0.22)
    add_bubble_pop(sfx, 1.82, 380, 740, 0.11, 0.26)
    add_bubble_pop(sfx, 2.95, 480, 960, 0.12, 0.28)
    add_bell_chime(sfx, 4.18, [NOTE_FREQ["E5"], NOTE_FREQ["G5"], NOTE_FREQ["C6"], NOTE_FREQ["E6"]], 0.72, 0.30)
    return bed, sfx, 2.55, 1.61


def build_streak_celebration():
    bed = make_buf()
    sfx = make_buf()
    step = 0.220  # Rising 136 BPM celebratory energy
    add_pad_chord(bed, 0.0, ["D4", "F4", "A4"], 1.40, 0.075)
    add_pad_chord(bed, 1.40, ["G4", "B4", "D5"], 1.40, 0.09)
    add_pad_chord(bed, 2.80, ["C4", "E4", "G4", "C5"], 2.20, 0.12)

    melody = [
        "D5", "F5", "A5", "G5", "F5", "A5",
        "G5", "B5", "D6", "C6", "B5", "D6",
        "C6", "E6", "G6", "E6", "C6", "G5", "C6", "E6", "G6",
    ]
    for i, nm in enumerate(melody):
        t = i * step
        if t < 4.70:
            amp = 0.14 + 0.08 * min(1.0, t / 3.2)
            add_marimba(bed, t, NOTE_FREQ[nm], 0.24, amp)
            if i % 2 == 0:
                add_kick(bed, t, 0.18 + 0.06 * min(1.0, t / 3.0))
            add_shaker(bed, t + 0.10, 0.055, seed=130 + i)

    # Rising star sparkles + flame ignite whoosh + confetti burst fanfare
    add_bell_chime(sfx, 0.75, [NOTE_FREQ["G5"]], 0.35, 0.22)
    add_bell_chime(sfx, 1.35, [NOTE_FREQ["A5"], NOTE_FREQ["C6"]], 0.40, 0.25)
    add_whoosh(sfx, 1.55, 0.38, 0.18, seed=201)
    add_bubble_pop(sfx, 3.05, 220, 1100, 0.14, 0.30)  # Confetti cannon pop
    add_bell_chime(sfx, 3.15, [NOTE_FREQ["C5"], NOTE_FREQ["E5"], NOTE_FREQ["G5"], NOTE_FREQ["C6"], NOTE_FREQ["E6"]], 0.85, 0.30)
    add_bell_chime(sfx, 4.25, [NOTE_FREQ["G5"], NOTE_FREQ["C6"], NOTE_FREQ["E6"]], 0.70, 0.28)
    return bed, sfx, 2.05, 2.28


def mix_track(ad_id, builder):
    bed, sfx, vo_start, vo_dur = builder()
    apply_vo_ducking(bed, vo_start, vo_dur, duck_level=0.38)
    combined = [bed[i] + sfx[i] for i in range(N_SAMPLES)]

    bed_wav = TMP_DIR / f"{ad_id}_bed.wav"
    write_wav(bed_wav, combined)

    vo_mp3 = VO_DIR / f"{ad_id}.mp3"
    out_mp3 = OUT_DIR / f"ad-{ad_id}.mp3"
    delay_ms = int(vo_start * 1000)

    cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", str(bed_wav),
        "-i", str(vo_mp3),
        "-filter_complex",
        f"[0:a]volume=0.82[bg];[1:a]aresample=44100,volume=1.35,adelay={delay_ms}|{delay_ms}[vo];[bg][vo]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=9,afade=t=out:st=4.78:d=0.22[out]",
        "-map", "[out]",
        "-t", "5.0",
        "-ac", "1", "-ar", "24000", "-b:a", "64k",
        str(out_mp3),
    ]
    subprocess.run(cmd, check=True)
    print(f"Built {out_mp3} ({out_mp3.stat().st_size // 1024} KB)")


def main():
    mix_track("heart-rescue", build_heart_rescue)
    mix_track("discover-malaysia", build_discover_malaysia)
    mix_track("speak-with-confidence", build_speak_with_confidence)
    mix_track("streak-celebration", build_streak_celebration)


if __name__ == "__main__":
    main()
