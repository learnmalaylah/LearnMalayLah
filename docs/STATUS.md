# LearnMalayLah — Project Status Checkpoint

**Last Updated**: 2026-12-16  
**Current Phase**: Milestones 1–3 + Mobile-First UX, Performance, Audio Architecture & Content Polish Sprint completed  
**Incremental Spend**: AED 0  

---

## 1. Completed Work

### Milestones 1–3: Foundation, Core Learning Loop & Branding
- Zero-budget React 19 + TypeScript + Vite 8 + Vanilla CSS + IndexedDB + PWA (`vite-plugin-pwa`) architecture.
- Dual course directions (**English → Malaysian Malay** & **Malay → English**), 4 playable starter lessons, 6 interactive exercise types, non-punitive mastery (zero hearts), local-first IndexedDB persistence with JSON export/import, SM-2 spaced-repetition review (`/review`), searchable Phrasebook (`/reference`), and Settings (`/settings`).

### Founder Feedback & Mobile-First Quality Sprint (2026-12-16)
- **Preserved Navigation & Identity**: Retained exact primary navigation (`Learn`, `Review`, `Reference`, `Settings`), **LearnMalayLah** brand, existing **Rimau** mascot artwork, Malaysian green/gold palette, light/dark themes, dual course switcher, and full IndexedDB progress compatibility.
- **Simplified Mobile-First Dashboard (`/learn`)**:
  - Replaced 4 large metric tiles with a single compact progress strip (streak, XP, mastery %, daily goal bar).
  - Simplified the hero to one focused **Continue Lesson** primary CTA with compact Rimau.
  - Replaced redundant review cards/buttons with a single slim review nudge when cards are due.
  - Built a visual, vertical stepping-stone learning path with clear completion indicators and shortened beginner-friendly lesson titles.
  - Tucked Achievements into a clean collapsible drawer below the path and moved internal curriculum/audio review status into **Settings → Curriculum & Audio Status**.
- **Mobile-First Polish Across All Views**:
  - Safe-area-aware (`viewport-fit=cover`) mobile bottom tab bar (`Learn`, `Review` with compact badge, `Reference`, `Settings`) and compact top bar.
  - Distraction-free lesson player with sticky thumb-reachable bottom action dock and keyboard-safe translation input scrolling.
  - Fixed mobile Landing Page header horizontal overflow (verified clean down to 320px & 390px).
  - Switched routing to `HashRouter` + direct fallback rendering so cloud preview proxies and static hosting never hit blank subpath screens.
- **Mascot, Logo & PWA Asset Performance**:
  - Header logo (`rimau-logo.webp`): `50,070 B` → **`1,992 B`** (**96.0% smaller**, inlined by Vite for 0-request first paint).
  - Dashboard/Lesson mascot (`rimau-mascot-sm.webp`): `50,070 B` → **`8,760 B`** (**82.5% smaller**).
  - Landing hero mascot (`rimau-mascot-lg.webp`): `50,070 B` → **`18,104 B`** (**63.8% smaller**).
  - Removed duplicate `public/assets/rimau-mascot.jpg` (50 KB) and unused template assets (`hero.png`, `vite.svg`).
  - Optimized PWA icons: `icon-512.png` `371.9 KB` → `33.7 KB` (**90.9% smaller**), `icon-192.png` `57.6 KB` → `8.1 KB` (**86.0% smaller**), `apple-touch-icon.png` `51.0 KB` → `7.4 KB` (**85.5% smaller**).
  - Switched above-the-fold logo & mascot to `loading="eager"` + `fetchPriority="high"` + explicit 1:1 dimensions (zero CLS).
- **Automated Audio Pipeline & Voice Provider Strategy (`scripts/audio/`)**:
  - Built zero-dependency automated CLI (`npm run audio:audit`, `npm run audio:sample`, `npm run audio:sync`) that extracts all spoken phrases from `src/curriculum/courses/*.ts` and `LandingPage.tsx`, deduplicates by `audioId` & normalized text (47 refs → 36 unique clips, 713 chars), tracks SHA-256 content hashes in `scripts/audio/audio-lock.json`, prunes orphaned files, and auto-regenerates `src/curriculum/audioManifest.ts`.
  - Implemented official REST adapters for **Microsoft Azure AI Speech** (`ms-MY-YasminNeural` / `ms-MY-OsmanNeural`), **Google Gemini 3.8 Flash TTS** (`gemini-3.8-flash-tts`), and **Google Cloud TTS** (`ms-MY-Wavenet-A/B`) plus Workbox `CacheFirst` offline audio caching (`mp3`/`wav`/`opus`).
  - Documented verified Google AI Pro **\$10/month** developer credit benefits, licensing audit, and exact expansion cost projections in `docs/AUDIO_STRATEGY.md`.

---

## 2. Verification Summary (2026-12-16)

| Check | Result |
| :--- | :--- |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (6 test files, 20/20 Vitest tests passed — including automated audio pipeline extraction/dedup/caching/pruning tests) |
| `npm run build` | Pass (PWA precache `490.24 KiB` with Workbox offline audio caching) |
| `npm run audio:audit` | Pass (47 raw refs → 11 deduped → 36 unique clips, 713 chars, ~1.04 min) |
| Remote Browser QA — Mobile `390×844` & `320×568` + Desktop `1280×800` + Zero-Iframe Phone View (`#/phone`) | Pass — 0 horizontal overflow, crisp inline WebP Rimau logo & mascot, 0 JS errors |

---

## 3. Pending Founder Decisions & Next Steps

1. **Choose & Provide One Free Voice API Key (`docs/AUDIO_STRATEGY.md`)**:
   - **Option A (Best Malaysian Malay Consistency — AED 0)**: Create a free Azure AI Speech **F0** resource (`southeastasia`, 500,000 neural chars/month hard-capped, no auto-billing) and provide `AZURE_SPEECH_KEY` so we can run `npm run audio:sample` and `npm run audio:sync` automatically.
   - **Option B (Fastest Setup — Zero Credit Card)**: Create a free Google AI Studio `GEMINI_API_KEY` (or claim your existing **Google AI Pro \$10/month** developer credits) so we can audition **Gemini 3.8 Flash TTS** (`ms-MY` + `en-US`) and sync all 36 clips automatically.
2. **Native Curriculum Review**: Review the 4 starter lessons with qualified native Malaysian educators to transition `reviewStatus` from `REVIEW_REQUIRED` to `NATIVE_REVIEWED`.
3. **Milestone 4 Curriculum Expansion**: Expand Unit 1 lessons — and run `npm run audio:sync` after each new lesson to generate only the new clips automatically.

## AI branch checkpoint (feature/ai-speech-experiments)
On-device Tiny-Malaysian-STT-CTC provider and Speaking Lab integration done and browser-tested (headless Chrome, offline verified). See docs/AI_ROADMAP.md. Not merged; provenance unresolved.

## Online AI Speaking Recognition Sprint Checkpoint (2026-12-28, `feature/ai-speech-experiments`)

- **Isolated Cloudflare Worker (`workers/speaking-api/`)**: Implemented native Workers AI binding (`@cf/openai/whisper-large-v3-turbo`), Web Crypto Firebase ID token verification, server-side audio magic-byte & WAV duration validation, and concurrency-safe `QuotaGuardDO` (10 attempts/user/day, 10 s max, 20% daily reserve, kill switch).
- **Mobile-first compressed recording (`src/ai/speech/audio.ts`)**: `startCompressedRecording` targets 24 kbps Opus (measured **15.2 KB / 5 s** in headless Chrome) with iOS Safari AAC/MP4 fallback, silence/empty detection before upload, immediate track release, and zero WASM loaded in online mode.
- **Speaking Lab V3 (`src/pages/SpeakingLabPage.tsx`)**: Multi-mode UI (Cloudflare Online, Tiny Malaysian STT Offline, Azure Research preview, Typed fallback) with Rimau mascot guidance and non-punitive error/quota/offline fallbacks.
- **Reusable lesson component (`src/components/SpeakingExerciseCard.tsx`)**: Supports `listen-repeat`, `read-aloud`, `speak-word`, and `complete-phrase` with optional typed/skip fallbacks (not yet enabled in public `LessonPage.tsx`).
- **PWA privacy**: Added `NetworkOnly` Workbox rule in `vite.config.ts` for `/transcribe`, `/quota`, and `/asr/`.
- **Verification**: 12 Vitest suites / 63 tests passing, ESLint clean, TypeScript clean, production build clean, Playwright verified desktop (1280px) + mobile (320/375/390/430px) in light & dark mode (0 px overflow) + online edge cases + 0 WASM requests in online mode.
- **Pending founder action**: Supply `CLOUDFLARE_ACCOUNT_ID` + Workers-scoped token to deploy `workers/speaking-api` and run live `ai/asr/benchmark_cloudflare.py` on the 40 FLEURS clips.

## Live Cloudflare Deployment & Benchmark Verification (2026-12-28)

- Deployed isolated experimental Worker `learnmalaylah-speaking-lab-api` to `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev` (production Worker `learnmalaylah` untouched; `main` untouched).
- Live 40-clip FLEURS Malaysian Malay benchmark (`ai/results/cloudflare-whisper-turbo.json`): **9.62% WER**, **3.11% CER**, **1,862.8 ms** median latency, **0% false accepts** on wrong answers and omitted words, empty output on 3 s silence, **14.29% WER** at 10 dB white noise.
- Real Cloudflare GraphQL Neuron billing verified: **410.958 Neurons across 57 calls (~8.47 audio minutes)** — confirms proportional per-second billing (~4.05 Neurons per 5 s clip, supporting ~197–205 daily users at AED 0 with 20% reserve).
