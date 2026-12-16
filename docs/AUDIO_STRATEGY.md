# LearnMalayLah — Audio & Pronunciation Strategy

## 1. Current Architecture (Implemented, AED 0)

LearnMalayLah uses a **static-first hybrid audio engine** (`src/engine/speech.ts` + `src/curriculum/audioManifest.ts`):

1. **Stable Asset Identifiers (`audioId`)**: Every vocabulary item and spoken exercise carries a permanent, deterministic `audioId` (e.g., `ms-my-selamat-pagi`, `ms-my-saya-nak-makan`, `en-us-good-morning`).
2. **Tier 1 — Static Pre-Generated or Native-Recorded Clips (`public/audio/`)**:
   - Fixed lesson audio is designed to be pre-generated or studio-recorded once and shipped as lightweight static `.mp3` / `.opus` clips.
   - Cached offline via Workbox `CacheFirst` (`learnmalaylah-audio-v1`, 90-day TTL) in `vite.config.ts`.
   - Zero per-play API requests, instant replay, consistent pronunciation across iOS/Android/desktop, and native `playbackRate = 0.72` for beginner slow mode (or dedicated slow clips).
3. **Tier 2 — Upgraded Browser Speech Fallback (Active Now)**:
   - Properly listens for `voiceschanged` so Chrome/Safari/Edge voices load before selection.
   - Ranks available voices to prefer **Neural / Natural / Enhanced / Google / Apple (`Yasmin`, `Osman`, `Amira`, `Samantha`)** over compact/eSpeak engines.
   - Strictly filters `ms-MY` / `ms` for Malay and `en-*` for English.
   - Clearly disclosed in **Settings → Audio & Curriculum Status** as a device voice fallback until static Malaysian recordings or approved neural clips are added.

---

## 2. Voice Provider Evaluation (Quality, Licensing & Cost)

| Option | Malaysian Malay (`ms-MY`) Quality | English Quality | Commercial Redistribution of Static Clips | Cost & Account Requirements | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Native Malaysian Human Recordings** | **Best** — authentic rhythm, warmth, and natural everyday intonation (`Jom!`, `Terima kasih`, `nak`) | Strong (Malaysian/international clear English) | **100% owned** (with simple contributor release) | AED 0 if recorded by founder/native friends, or modest studio fee later | **Best long-term flagship choice** for Unit 1 & key cultural phrases |
| **Microsoft Azure AI Speech (`ms-MY-YasminNeural`, `ms-MY-OsmanNeural`)** | **Very High** — best-in-class commercial neural Malaysian Malay (female + male voices) | **Very High** (`en-GB-SoniaNeural`, `en-US-JennyNeural`) | Permitted via official Azure Speech API (verify F0 vs S0 terms before commercial launch; **never** use unofficial Edge TTS scrapers) | **F0 Free Tier**: 500,000 neural chars/month with hard cap (no auto-billing); **requires Azure account + card identity verification**. S0 pay-as-you-go: \$15 / 1M chars. | **Recommended pre-generation option** if founder approves Azure account setup |
| **Google Cloud Text-to-Speech (`ms-MY-Wavenet-A/B/C/D`)** | Good–High Malaysian Malay WaveNet voices | Very High (WaveNet / Neural2) | Permitted under Google Cloud terms | 1M WaveNet chars/month free, **but requires enabling a Google Cloud billing account (auto-bills on overage)** | Secondary option; higher accidental-billing risk than Azure F0 |
| **Open-Source Self-Hosted TTS (Piper, Kokoro, MMS-TTS, XTTS v2)** | **Gap**: Piper (GPL-3.0) & Kokoro (Apache 2.0) lack official high-quality `ms-MY` packs; Meta MMS-TTS (`zsm`) is **CC-BY-NC-4.0 (non-commercial)**; XTTS v2 is **CPML (non-commercial)** | High (Kokoro / Piper) | **Blocked for `ms-MY`** on non-commercial licenses | AED 0 | Not viable for commercial Malaysian Malay audio |
| **Browser Web Speech API (Current Fallback)** | Variable by OS/browser (good on modern iOS/macOS Enhanced & Edge; robotic on default Linux/older Android) | Good on modern iOS/macOS/Chrome | Built into user's browser | AED 0, no accounts | Keep as permanent offline fallback |

---

## 3. Decision Pending Founder Approval

No external accounts, API keys, or billing have been enabled. To replace the browser fallback with human-like static audio across all 4 starter lessons (~25 short clips, < 600 KB total as 48 kbps MP3/Opus):

- **Option A (Recommended — Zero Cost, Zero Cloud Accounts)**: Record the ~25 short Unit 1 clips with 1–2 native Malaysian speakers (phone voice memo in a quiet room, cleaned and normalized to `-16 LUFS` 48 kbps MP3/Opus in `public/audio/ms-MY/`).
- **Option B (Fast Neural Pre-Generation)**: Approve creating an Azure AI Speech **F0 Free** resource (500k chars/mo hard-capped) and run a one-time offline batch script using `ms-MY-YasminNeural` & `ms-MY-OsmanNeural` to export static clips into `public/audio/`.
- **Option C (Hybrid)**: Use native Malaysian recordings for `English → Malay` Unit 1 and either native or approved neural voices as the curriculum scales.
