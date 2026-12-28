# LearnMalayLah — AI Speaking Recognition Handoff Guide (Multi-Account Continuity)

This document enables seamless continuation of AI speaking development from any Antigravity account or cloud session without repeating completed research or touching `main` / production.

---

## 1. Branch & Isolation Map

- **Active experimental branch**: `feature/ai-speech-experiments`
- **Production branch (`main`)**: Untouched. Do **not** merge into `main` until the founder completes physical smartphone testing ([MOBILE_TESTING_CHECKLIST.md](MOBILE_TESTING_CHECKLIST.md)) and explicitly approves.
- **Production Cloudflare Worker**: `learnmalaylah` — **DO NOT MODIFY**.
- **Isolated Speaking API Worker**: `learnmalaylah-speaking-lab-api`  
  URL: `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev`  
  Source: `workers/speaking-api/`
- **Isolated Speaking Preview Worker (Static HTTPS)**: `learnmalaylah-speaking-preview`  
  URL: `https://learnmalaylah-speaking-preview.learnmalaylah.workers.dev/#/lab/speaking`  
  Source: `workers/speaking-preview/` (adds `X-Robots-Tag: noindex, nofollow, noarchive`)

---

## 2. Settled Architecture & Verified Benchmarks

- **Primary experimental online provider**: Cloudflare Workers AI `@cf/openai/whisper-large-v3-turbo` via native `[ai]` binding (`env.AI`) — MIT weights, verified zero data retention, commercial use permitted, AED 0 free tier (10,000 Neurons/day).
- **Verified 40-clip FLEURS Malaysian Malay benchmark** (`ai/results/cloudflare-whisper-turbo.json`):
  - **WER**: `9.62%` | **CER**: `3.11%` | **Median latency**: `1,862.8 ms`
  - **0% false accepts** on wrong answers (0/40) and omitted words (0/3); empty string on 3 s silence; `14.29%` WER at 10 dB white noise.
  - **Real GraphQL Neuron billing**: `410.958` Neurons across `57` live calls (~8.47 audio min) — confirms proportional per-second billing (~4.05 Neurons per 5 s clip, ~197–205 daily users at AED 0 with 20% reserve).
- **Preserved offline research**: `Scicom-intl/Tiny-Malaysian-STT-CTC` (16.1% browser WER, 57.1 MB opt-in, ~1.1 GB Chrome RSS) remains preserved in `src/ai/speech/onDevice/`, `notebooks/`, and `docs/AI_PROVENANCE.md` (commercial hold pending Scicom-intl reply; draft emails in `docs/licensing/`).
- **Optional future pronunciation scoring**: Microsoft Azure Speech `ms-MY` researched and documented in `docs/AI_ROADMAP.md` (S0 \$1.00/hr; F0 non-commercial only; phoneme names/syllables/prosody are `en-US` only).

---

## 3. Security, Quota & Pre-Inference Guards (`workers/speaking-api`)

- **Firebase Auth**: Verifies `RS256` ID tokens for project `learnmalaylah-85c6b` (`workers/speaking-api/src/auth.ts`).
- **Beta Allowlist**: `REQUIRE_BETA_ALLOWLIST = "true"`. Set allowed testers via Wrangler secrets (`BETA_TESTER_EMAILS` and/or `BETA_TESTER_UIDS`).
- **CORS**: Restricted strictly to `https://learnmalaylah-speaking-preview.learnmalaylah.workers.dev`, `http://localhost:5173`, and `http://127.0.0.1:5173`.
- **Pre-inference duration validation** (`workers/speaking-api/src/audioValidation.ts`):
  - Parses exact duration **before** calling `env.AI.run()` for **all 4 formats**: WAV (RIFF), Ogg/Opus (granule), MP4/M4A (`moov -> mvhd` v0/v1 + `mdhd`), and WebM/Matroska (`Info.Duration` + `Cluster.Timecode` fallback for live MediaRecorder streams).
  - Enforces strict compressed byte cap (`128 KB` compressed / `256 KB` WAV) + post-inference `transcription_info.duration` defense-in-depth.
- **Quota Guard (`QuotaGuardDO`)**: Concurrency-safe SQLite Durable Object enforcing 10 attempts/user/day, 10 s max clip, 20% daily Neuron reserve (8,000 usable/day), 2 s rate limit, 15 s duplicate-audio dedup, failed-call refund, and `EMERGENCY_DISABLE` kill switch.
- **Privacy**: Zero audio/transcript persistence or logging, `Cache-Control: no-store, private`, and Workbox `NetworkOnly` rule in `vite.config.ts`.

---

## 4. Redeploy Commands (Cloud Shell / Remote Agent)

Never commit credentials. Provide `CLOUDFLARE_API_TOKEN` via environment secret and `CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05`:

```bash
# 1. Redeploy API Worker
cd workers/speaking-api
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy

# 2. Rebuild and redeploy isolated HTTPS Preview Worker
cd ../..
VITE_ENABLE_AI_LAB=true VITE_SPEAKING_API_URL=https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev npm run build
cd workers/speaking-preview
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy

# 3. Restore clean local production build (no AI lab)
cd ../..
npm run build
```

---

## 5. Next Steps After Founder Physical Phone Approval

1. Review physical iPhone & Android checklist results ([MOBILE_TESTING_CHECKLIST.md](MOBILE_TESTING_CHECKLIST.md)).
2. Integrate `src/components/SpeakingExerciseCard.tsx` behind an optional feature flag in `LessonPage.tsx` (post-lesson optional practice, always skippable with typed fallback).
3. Wire production LearnMalayLah Firebase Auth context into `SpeakingLabPage` / `SpeakingExerciseCard` so signed-in learners never enter a Web API key manually.
4. Merge `feature/ai-speech-experiments` into `main` only after explicit founder approval.

---

## 6. Restricted-Beta Lesson Integration (`feature/ai-speaking-integration`)

- **Integrated Lessons (2 complete-phrase speaking exercises each, placed at lesson end after vocabulary)**:
  - Unit 1 end: `en-ms-u1-l4` (*Yes, No & Simple Questions*) — `Tidak, terima kasih.`, `Di mana tandas?`
  - Unit 2: `en-ms-u2-l8` (*Ordering at a Mamak*) — `Teh tarik ais satu, kurang manis.`, `Maaf, boleh kira?`
  - Unit 2: `en-ms-u2-l10` (*Asking for Directions*) — `Jalan terus.`, `Maaf, tumpang tanya, di mana stesen LRT?`
  - Unit 3: `en-ms-u3-l12` (*Family & Friends*) — `Ini ibu dan ayah saya.`, `Abang, kakak, adik.`
  - Unit 3: `en-ms-u3-l14` (*Everyday Malaysian Conversations*) — `Jom kita minum kopi!`, `Jumpa lagi!`
- **Unified Firebase Auth (`useSpeakingBetaAccess`)**: Reuses the main app's existing Firebase Auth (`AuthContext` + `getCurrentAuthIdToken()`, supporting both Google Sign-In and Email/Password). Server-side `BETA_TESTER_EMAILS` / `BETA_TESTER_UIDS` Wrangler secrets gate speaking exercises automatically via `GET /quota` — guests and non-beta learners experience normal lessons with zero disruption.
- **Production Data Isolation on Preview**: Built with `VITE_FLAG_CLOUD_SYNC=false`, `VITE_FLAG_LEADERBOARD=false`, `VITE_ENABLE_SPEAKING_LESSONS=true`, `VITE_ENABLE_AI_LAB=true`, and `VITE_SPEAKING_API_URL=https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev`. `isCloudApiAvailable()` honors `VITE_FLAG_CLOUD_SYNC=false`, guaranteeing zero writes to production D1 `learnmalaylah-db`.
- **Zero-Penalty & Anti-Duplicate XP**: Speaking exercises never deduct hearts or block progression on mismatches, errors, quota exhaustion, or skips. Passing awards `+5 XP` once per unique speaking exercise ID (`awardedSpeakingIdsRef`), and skipping awards `0 XP`.
- **Lean Preview Bundle**: Zero offline `.onnx` model weights, zero `public/ai/ort/` WASM files, and zero notebooks are bundled in the preview deployment.

---

## 7. Pre-Beta Mobile UX, Auth, Guest Gating & Audio Refinements (`feature/ai-speaking-integration`)

- **Onboarding & Auth Flow**:
  - 3-step mobile-friendly onboarding (`OnboardingPage.tsx`): Welcome → Choose Language (`Malay` / `English`) → Choose how to continue (`Continue with Google`, `Create an account with email`, `Sign in to an existing account`, `Continue as guest`). Never silently redirects to guest mode. Returning authenticated users go directly to `/learn`.
  - Redesigned `AuthPage.tsx` + `AuthPage.css`: responsive desktop 2-column & mobile single-card Rimau identity, prominent Google button, 2-mode switch (`Sign in` / `Create account`), password visibility toggle (`Eye`/`EyeOff`), discreet inline `Forgot password?` flow, and discreet `<ThemeToggleButton />`.
- **Guest Access Restricted to Unit 1**:
  - `computeCourseProgression` / `getLessonAccessStatus` accept `{ isAuthenticated?: boolean }`. Guests (`isAuthenticated: false`) unlock all of Unit 1 sequentially; Units 2+ require a free account (`requiresAccount: true`) across `DashboardPage`, direct URLs in `LessonPage`, and `ReviewPage`. Previously completed later-unit progress is **never deleted** and restores automatically upon signing in.
- **Default Light Mode & Simplified Naming**:
  - New visitors default to `light` mode (`db.ts`) with a pre-paint anti-flash script in `index.html` (`lml_theme_v1` in `localStorage`) that still honors returning users' saved dark-mode preference.
  - All user-facing UI references to `"Malaysian Malay"` simplified to `"Malay"` while preserving internal `ms-MY` locales, Kore/Aoede Malaysian voices, and authentic Malaysian Malay curriculum.
- **Typo-Tolerant Answer Grading (`src/engine/evaluator.ts`)**:
  - Length-aware Damerau-Levenshtein matching (0 edits for ≤3-char words, 1 edit for 4–7 chars, 2 edits for ≥8 chars, max 2 edits per phrase) with 60+ protected meaning-changing pairs (`kita`/`kami`, `air`/`ais`, `nak`/`tak`, `manis`/`masin`, etc.) and strict word order for `sentence-builder`. Accepted typos preserve combo/hearts and show a discreet correction (`"Almost perfect! The correct spelling is ..."`).
- **Fast Lesson Audio & Silent-Mode Session (`src/engine/speech.ts`, `src/engine/audioSession.ts`)**:
  - Feature-detected `navigator.audioSession.type = 'playback'` before lesson audio/SFX and immediately restored after microphone `MediaStream` tracks stop (`src/ai/speech/audio.ts`).
  - Lightweight background preloading (`preloadLessonAudio`) of current + next exercise MP3s into a bounded 40-clip RAM cache (`prefetchedArrayBufferCache` + `decodedBufferCache`), plus removal of redundant `audio.load()` pipeline resets.

