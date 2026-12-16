# LearnMalayLah — Automated Audio Pipeline & Voice Provider Strategy

**Last Updated**: 2026-12-16  
**Incremental Spend**: AED 0  

---

## 1. Automated End-to-End Audio Pipeline (`scripts/audio/`)

Whenever a new lesson, vocabulary item, or exercise is added under `src/curriculum/courses/*.ts`, LearnMalayLah's automated CLI pipeline handles the entire workflow with zero manual file downloading, renaming, or uploading:

| Command | What It Does |
| :--- | :--- |
| `npm run audio:audit` | Extracts every spoken phrase from `src/curriculum/courses/*.ts` and `LandingPage.tsx`, deduplicates by `audioId` & normalized text, checks cache/orphans, and prints exact character & cost projections (works 100% offline, AED 0). |
| `npm run audio:sample` | Generates a side-by-side **Voice Audition Pack** (4 Malaysian Malay + 2 English phrases across primary & secondary voices) into `public/audio/samples/<provider>/`. |
| `npm run audio:sync` | Incrementally synthesizes **only new or changed clips** (tracked by SHA-256 hash in `scripts/audio/audio-lock.json`), skips unchanged clips, aliases duplicate text automatically, prunes orphaned files, and auto-regenerates `src/curriculum/audioManifest.ts` so the app + Workbox PWA offline cache pick them up immediately. |

### Pipeline Architecture
- **`scripts/audio/extract.mjs`**: Uses the installed TypeScript compiler API (zero extra npm dependencies) to parse all course files and landing demo phrases, deduplicate by `audioId` and normalized text, and calculate exact usage/cost projections.
- **`scripts/audio/providers.mjs`**: Official, commercial-safe REST adapters (never using unofficial scraped endpoints):
  - `azure`: Microsoft Azure AI Speech REST API (`ms-MY-YasminNeural`, `ms-MY-OsmanNeural`, `en-US-JennyNeural`, `en-GB-SoniaNeural`, direct 24kHz 48kbps MP3, SSML slow-speed support).
  - `gemini`: Google Gemini API TTS (`gemini-3.8-flash-tts` / `gemini-3.8-flash-lite-tts` with structured `speechMetadata.style` for authentic Malaysian Malay `ms-MY` and clear English; optional `ffmpeg` WAV→MP3 transcode).
  - `google-cloud`: Google Cloud Text-to-Speech REST API (`ms-MY-Wavenet-A/B`, `en-US-Neural2-F/D`, direct MP3).
- **`scripts/audio/sync.mjs`**: Orchestrates incremental content-hash sync, orphan cleanup, and `src/curriculum/audioManifest.ts` code generation.
- **Security**: All provider credentials (`AZURE_SPEECH_KEY`, `GEMINI_API_KEY`, `GOOGLE_CLOUD_TTS_API_KEY`) are **CLI-only build-time environment variables** (never prefixed with `VITE_`), so no API key is ever bundled into the client app.

---

## 2. AI Voice Provider Evaluation (Verified Dec 2026)

| Provider | Malaysian Malay (`ms-MY`) Quality & Consistency | English Quality | Commercial Rights | Cost & Free Allowances | Setup Required |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Microsoft Azure AI Speech (`ms-MY-YasminNeural`, `ms-MY-OsmanNeural`)** | **Best deterministic `ms-MY` consistency** — dedicated Malaysian Malay female & male neural voices with native SSML prosody control | **Very High** (`en-US-JennyNeural`, `en-GB-SoniaNeural`) | Commercial redistribution of pre-generated static clips permitted via official Azure API (verify F0 vs S0 terms before commercial launch; **never** scrape Edge TTS) | **F0 Free**: 500,000 neural chars/month forever, **hard-capped (HTTP 429, no auto-billing)**. Paid S0: \$15 / 1M chars. | Free Azure account (card identity check), create Speech F0 resource in `southeastasia` |
| **Google Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts` / `flash-lite`)** | **Very expressive & natural** (supports 101+ languages with `speechMetadata.style` prompting; audition `ms-MY` accent consistency before full roll-out) | **Very High** (30 prebuilt voices: `Kore`, `Puck`, `Aoede`, `Charon`, etc.) | Google claims no ownership of generated audio. Free tier outside EEA/UK/CH may use data for product improvement; Paid Tier (covered by Google AI Pro credits) uses commercial data terms. Note: not permitted for under-18-targeted services per Gemini terms. | **AI Studio Free Tier**: \$0 (no credit card!). **Paid Tier**: ~\$0.009–\$0.0135/min (2026) / ~\$0.018–\$0.027/min (2027), **covered by Google AI Pro's \$10/month developer credits**. | Free Google AI Studio API key (zero credit card for Free Tier; optional Google AI Pro credit claim for Paid Tier) |
| **Google Cloud TTS (`ms-MY-Wavenet-A/B/C/D`)** | Good–High dedicated `ms-MY` WaveNet voices (2 female, 2 male) | Very High (Neural2 / WaveNet / Chirp 3 HD) | Commercial use & static storage permitted | 1M WaveNet chars/month free; paid \$16 / 1M chars (WaveNet). **Requires billing account (auto-bills on overage)**, though Google AI Pro's \$10/mo Cloud credits apply. | Google Cloud project + billing account + TTS API key |
| **Open-Source Self-Hosted TTS** | **Mixed**: Mesolitica `MeloTTS-MS` is **MIT-licensed** (commercial OK) but needs PyTorch + GPU/heavy CPU and sounds less natural than Azure/Gemini. `Malaysian-F5-TTS`, Meta MMS-TTS (`zsm`), and Coqui XTTS v2 are **non-commercial** (`CC-BY-NC` / `CPML`). | High (`Kokoro` Apache 2.0, `Piper` GPL-3.0) | `MeloTTS-MS` (MIT) & `Kokoro` (Apache 2.0) OK; others blocked for commercial use | AED 0 (compute-heavy in cloud VM without GPU) | Not recommended as primary Malay voice over Azure/Gemini |
| **Browser Web Speech API (Active Fallback)** | Variable by OS/browser | Good on modern iOS/macOS/Chrome | Built into browser | AED 0 | Already active as automatic fallback |

---

## 3. Google AI Pro Subscription Benefits (Verified)

As of late 2026, an active **Google AI Pro** subscription includes **\$10 USD/month in Google Developer Program GenAI & Google Cloud developer credits** (claimable inside Google AI Studio; monthly grants accumulate and remain valid for 12 months).

- Those included **\$10/month** credits can fund **Gemini 3.8 Flash TTS** (buying ~370–1,100 minutes/month of neural audio at **\$0 extra out-of-pocket**) or **Google Cloud Text-to-Speech**.
- Activating those credits requires explicitly claiming them in Google AI Studio and linking a Cloud billing account (so set a billing alert / hard budget cap before linking). Alternatively, **Google AI Studio Free Tier** requires **no billing account and no credit card**.

---

## 4. Exact Usage & Expansion Cost Calculations (Live Extracted)

Measured directly from LearnMalayLah via `npm run audio:audit`:
- **Current inventory**: 47 raw references → **11 duplicates automatically removed** → **36 unique clips** (19 `ms-MY` + 17 `en-US`), **713 characters** (~62 seconds / ~0.37 MB as 48 kbps MP3).

| Stage | Lessons | Unique Clips | Characters | Est. Audio | Est. Static MP3 Size | Azure F0 Free (500k/mo) | Azure S0 Paid | Gemini Flash-Lite (2027 Paid Rate) | Google Cloud WaveNet (1M/mo Free) |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- | ---: | ---: | :--- |
| **Current App (4 playable + landing)** | 4 | 36 | 713 | ~1.0 min | ~0.37 MB | **\$0 (0.14% of free)** | \$0.01 | \$0.02 | **\$0 (0.07% of free)** |
| **Unit 1 Expanded (1 direction)** | 15 | ~135 | ~2,674 | ~3.9 min | ~1.37 MB | **\$0 (0.53% of free)** | \$0.04 | \$0.07 | **\$0 (0.27% of free)** |
| **Unit 1 Both Directions** | 30 | ~270 | ~5,348 | ~7.8 min | ~2.74 MB | **\$0 (1.07% of free)** | \$0.08 | \$0.14 | **\$0 (0.53% of free)** |
| **Full Core Course (1 direction)** | 60 | ~540 | ~10,695 | ~15.6 min | ~5.47 MB | **\$0 (2.14% of free)** | \$0.16 | \$0.28 | **\$0 (1.07% of free)** |
| **Full Dual-Direction Platform** | 120 | ~1,080 | ~21,390 | ~31.1 min | ~10.93 MB | **\$0 (4.28% of free)** | \$0.32 | \$0.56 | **\$0 (2.14% of free)** |

*(Doubling clips to include dedicated `--include-slow` recordings still stays under 9% of a single month's Azure F0 Free allowance even at 120 lessons!)*
