# LearnMalayLah — Automated Audio Pipeline & Voice Provider Strategy

**Last Updated**: 2026-12-17  
**Incremental Spend**: AED 0  
**Audio Coverage**: **137 / 137 unique clips (`100.0%`)** — `77/77 ms-MY` (`Kore`) + `60/60 en-US` (`Aoede`) · `117/117` vocabulary (`100%`) · `132/132` spoken exercises (`100%`) · `23/23` listening exercises (`100%`)

---

## 1. Automated End-to-End Audio Pipeline (`scripts/audio/`)

Whenever a new lesson, vocabulary item, or exercise is added under `src/curriculum/courses/*.ts`, LearnMalayLah's automated CLI pipeline handles the entire workflow with zero manual file downloading, renaming, or uploading:

| Command | What It Does |
| :--- | :--- |
| `npm run audio:audit` | Extracts every spoken phrase from `src/curriculum/courses/*.ts` and `LandingPage.tsx`, deduplicates by `audioId` & normalized text, checks cache/orphans, and prints exact character & cost projections (works 100% offline, AED 0). |
| `npm run audio:sample` | Generates a side-by-side **Voice Audition Pack** (4 Malaysian Malay + 2 English phrases across primary & secondary voices) into `public/audio/samples/<provider>/`. |
| `npm run audio:sync` | Incrementally synthesizes **only new or changed clips** (tracked by SHA-256 hash in `scripts/audio/audio-lock.json` flushed per clip), skips unchanged clips, normalizes loudness to **-16 LUFS** (EBU R128) via `ffmpeg`, prunes orphaned files, and auto-regenerates `src/curriculum/audioManifest.ts` + `src/curriculum/audioInlineBundle.ts`. |
| `npm run audio:validate` | Automated CI/build validator verifying 100% vocabulary, sentence, and listening audio coverage, `ffprobe` MP3 decode validity, `ffmpeg volumedetect` non-silence (`> -45 dB`), and `dist/audio/` production build availability. |

### Pipeline & Playback Architecture
- **`scripts/audio/extract.mjs`**: Uses the installed TypeScript compiler API (zero extra npm dependencies) to parse all course files and landing demo phrases, deduplicate by `audioId` and normalized text, and calculate exact usage/cost projections.
- **`scripts/audio/providers.mjs`**: Official, commercial-safe API adapters (never using unofficial scraped endpoints or non-commercial `CC-BY-NC` models):
  - `gemini` (**Active Default**): Official Google Gemini API using approved **`Kore`** (`ms-MY`) and **`Aoede`** (`en-US`) voices across free-tier REST TTS models (`gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts`, `gemini-3.1-flash-tts-preview`, `gemini-2.5-flash-preview-tts`) with automatic fallback to official Gemini Live API (`gemini-3.1-flash-live-preview` / `gemini-2.5-flash-native-audio-latest`) verified by `outputAudioTranscription` and max-duration checks, then transcoded via `ffmpeg` (`24 kHz`, `48 kbps` mono MP3, EBU R128 `-16 LUFS` loudness normalization).
  - `azure`: Microsoft Azure AI Speech REST API (`ms-MY-YasminNeural`, `ms-MY-OsmanNeural`, `en-US-JennyNeural`, `en-GB-SoniaNeural`, direct 24kHz 48kbps MP3, SSML slow-speed support).
  - `google-cloud`: Google Cloud Text-to-Speech REST API (`ms-MY-Wavenet-A/B`, `en-US-Neural2-F/D`, direct MP3).
- **`scripts/audio/sync.mjs`**: Orchestrates incremental content-hash sync with per-clip lockfile flush, orphan cleanup, and `src/curriculum/audioManifest.ts` code generation.
- **`src/engine/speech.ts` & `vite.config.ts` (iOS Safari / Android Chrome / Installed PWA Playback)**:
  - Uses a single shared `playsinline` `HTMLAudioElement` (`defaultPlaybackRate` + `playbackRate` set to `1.0×` normal / `0.72×` slow) paired with a synchronously gesture-unlocked **Web Audio API (`AudioContext.decodeAudioData`) fallback** + in-memory `AudioBuffer` cache so pronunciation audio plays cleanly even on mobile Safari & installed PWAs.
  - Excludes `.mp3` files from Workbox precache (which serves `200 OK` without HTTP `206 Partial Content` Range headers and breaks iOS Safari `<audio>`) and caches `/audio/*.mp3` via Workbox `CacheFirst` with **`rangeRequests: true`** (`learnmalaylah-audio-v2`, 90-day offline retention).
  - Prevents overlapping audio cleanly: `playLessonAudio()` cancels any active HTMLAudio, WebAudio `AudioBufferSourceNode`, `speechSynthesis`, and sound effects (`stopSoundEffects()`), and updates previous `AudioButton` states immediately.
- **Security**: All provider credentials (`AZURE_SPEECH_KEY`, `GEMINI_API_KEY`, `GEMINI_API_KEY_RAW`, `GOOGLE_CLOUD_TTS_API_KEY`) are **CLI-only build-time environment variables** (never prefixed with `VITE_`), so no API key is ever bundled into the client app.

---

## 2. AI Voice Provider Evaluation (Verified Dec 2026)

| Provider | Malaysian Malay (`ms-MY`) Quality & Consistency | English Quality | Commercial Rights | Cost & Free Allowances | Setup Required |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Google Gemini TTS & Live (`Kore` ms-MY, `Aoede` en-US) — Active** | **Very expressive & natural** Malaysian Malay (`ms-MY`) with Kuala Lumpur style prompting & verbatim transcription checks | **Very High** (`Aoede`) | Per Gemini API Additional Terms (`ai.google.dev/gemini-api/terms`), Google claims no ownership of output and does not ban commercial use. **Free-tier caveat**: unpaid tier inputs/outputs may be used for model improvement and reviewed by humans; **EEA, UK, and Switzerland end-user distribution requires Paid Tier, Azure Speech, or native Malaysian studio recordings**. Not for under-18-targeted services. | **AI Studio Free Tier**: \$0 (no credit card). **Paid Tier**: ~\$0.009–\$0.027/min (covered by Google AI Pro \$10/mo developer credits if claimed). | Free Google AI Studio API key (`GEMINI_API_KEY_RAW`) |
| **Microsoft Azure AI Speech (`ms-MY-YasminNeural`, `ms-MY-OsmanNeural`)** | **Best deterministic `ms-MY` consistency** — dedicated Malaysian Malay female & male neural voices with native SSML prosody control | **Very High** (`en-US-JennyNeural`, `en-GB-SoniaNeural`) | Commercial redistribution of pre-generated static clips permitted via official Azure API (verify F0 vs S0 terms before commercial launch; **never** scrape Edge TTS) | **F0 Free**: 500,000 neural chars/month forever, **hard-capped (HTTP 429, no auto-billing)**. Paid S0: \$15 / 1M chars. | Free Azure account (card identity check), create Speech F0 resource in `southeastasia` |
| **Google Cloud TTS (`ms-MY-Wavenet-A/B/C/D`)** | Good–High dedicated `ms-MY` WaveNet voices (2 female, 2 male) | Very High (Neural2 / WaveNet / Chirp 3 HD) | Commercial use & static storage permitted | 1M WaveNet chars/month free; paid \$16 / 1M chars (WaveNet). **Requires billing account (auto-bills on overage)**, though Google AI Pro's \$10/mo Cloud credits apply. | Google Cloud project + billing account + TTS API key |
| **Open-Source Self-Hosted TTS** | **Mixed**: Mesolitica `MeloTTS-MS` is **MIT-licensed** (commercial OK) but needs PyTorch + GPU/heavy CPU and sounds less natural than Azure/Gemini. `Malaysian-F5-TTS`, Meta `facebook/mms-tts-zsm`, and Coqui XTTS v2 are **non-commercial** (`CC-BY-NC` / `CPML` — strictly avoided). | High (`Kokoro-82M` Apache 2.0, `Piper` GPL-3.0) | `MeloTTS-MS` (MIT) & `Kokoro` (Apache 2.0) OK; `CC-BY-NC` models blocked | AED 0 (compute-heavy without GPU) | Not recommended as primary Malay voice over Gemini/Azure |
| **Browser Web Speech API (Explicit-Only Preview Fallback)** | Variable by OS/browser (never silently substituted for curriculum clips) | Good on modern iOS/macOS/Chrome | Built into browser | AED 0 | Disabled for curriculum clips by ADR-013 |

---

## 3. Google AI Pro Subscription Benefits (Verified)

As of late 2026, an active **Google AI Pro** subscription includes **\$10 USD/month in Google Developer Program GenAI & Google Cloud developer credits** (claimable inside Google AI Studio; monthly grants accumulate and remain valid for 12 months).

- Those included **\$10/month** credits can fund **Gemini Paid Tier TTS** (upgrading to commercial no-training data terms for EEA/UK/CH launches at **\$0 extra out-of-pocket**) or **Google Cloud Text-to-Speech**.
- Activating those credits requires explicitly claiming them in Google AI Studio and linking a Cloud billing account (set a billing alert / hard budget cap first). Until then, **Google AI Studio Free Tier** requires **no billing account and no credit card**.

---

## 4. Before-and-After Audio Coverage Audit (2026-12-17) & Expansion Cost Projections

Measured via `npm run audio:audit` and `npm run audio:validate`:

| Metric | Before Sprint (`5ccfc20`) | After Sprint (`100%`) |
| :--- | ---: | ---: |
| Unique curriculum & landing clips | `69 / 137` (`50.4%`) | **`137 / 137` (`100.0%`)** |
| Malaysian Malay (`ms-MY`, `Kore`) clips | `19 / 77` (`24.7%`) | **`77 / 77` (`100.0%`)** |
| English (`en-US`, `Aoede`) clips | `50 / 60` (`83.3%`) | **`60 / 60` (`100.0%`)** |
| Vocabulary items with active MP3 | `51 / 117` (`43.6%`) | **`117 / 117` (`100.0%`)** |
| Spoken exercises with active MP3 | `66 / 131` (`50.4%`, +1 missing ref `en-ms-u1-l4-ex2`) | **`132 / 132` (`100.0%`)** |
| Listening & Audio-to-Picture exercises | `11 / 23` (`47.8%`) | **`23 / 23` (`100.0%`)** |
| Corrupt / Silent MP3 files | `0` corrupt / `0` silent | **`0` corrupt / `0` silent** |
| Total static MP3 footprint (`24 kHz`, `48 kbps`) | `~795 KB` | **`1,570.0 KB` (`~1.53 MB`)** |
| Production `dist/audio/` verified | Partial (`69`) | **`137 / 137` ALL PRESENT** |
| Human Native-Speaker Pronunciation Review | Provisional (`REVIEW_REQUIRED`) | **Flagged for native Malaysian review** (especially short colloquial Malay clips like `nak`, `tak`, `dah`, `jom`, and compound numbers/prices) |

### Expansion Cost Projections (Live Extracted Baseline: `2,841` chars / `4.23 min` across 30 lessons)

| Stage | Lessons | Unique Clips | Characters | Est. Audio | Est. Static MP3 Size | Azure F0 Free (500k/mo) | Azure S0 Paid | Gemini Flash-Lite (Paid Rate) |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- | ---: | ---: |
| **Current App (30 playable + landing)** | 30 | 137 | 2,841 | ~4.2 min | **1.53 MB** | **\$0 (0.57% of free)** | \$0.04 | \$0.08 |
| **Full Core Course (1 direction)** | 60 | ~274 | ~5,682 | ~8.5 min | ~3.0 MB | **\$0 (1.14% of free)** | \$0.09 | \$0.15 |
| **Full Dual-Direction Platform** | 120 | ~548 | ~11,364 | ~16.9 min | ~6.0 MB | **\$0 (2.27% of free)** | \$0.17 | \$0.30 |

