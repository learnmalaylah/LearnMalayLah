# LearnMalayLah — Final AI Development Consolidation & Handoff (`docs/AI_FINAL_HANDOFF.md`)

> **Date**: 2026-12-29
> **Canonical Branch**: `main` (consolidated from `feature/ai-speaking-integration` and production-safe parts of `feature/ai-speech-experiments`)
> **Budget Status**: **AED 0** — Zero paid APIs, zero billing enabled, zero custom domain purchases, live ads and payments strictly disabled (`liveRewardedAdsEnabled: false`).

---

## 1. Branch & Commit Consolidation Audit

All completed, production-safe AI work has been verified and consolidated onto `origin/main` without overwriting any curriculum, authentication, rewarded advertising, or owner admin features:

| Branch / Tag | Commit | Role & Status |
| :--- | :--- | :--- |
| **`origin/main`** | `ea88401` (+ this handoff commit) | **Canonical production branch.** Contains full 2-chapter / 20-unit / 312-lesson curriculum, 44 speaking exercises, Cloudflare Whisper speaking integration, Owner Admin `/#/admin`, GAM GPT rewarded ad framework (disabled), and all 25 Vitest suites. |
| **`origin/feature/ai-speaking-integration`** | `cde75e7` | **100% merged/ancestral into `main`** (`git log main..feature/ai-speaking-integration` = 0 unmerged commits; worktree clean). Preserved on GitHub for reference. |
| **`origin/feature/ai-speech-experiments`** | `23231d2` | **Preserved research branch.** Retains historical offline ONNX/WASM speaking lab experiments and licensing research. Every production-safe improvement (pre-inference WebM/MP4/WAV duration parsing, Durable Object quota guard, Opus/AAC mobile recording, `SpeakingExerciseCard`, `audioSession` restoration, production CORS) is already integrated and strictly newer on `main`. |
| **`pre-sprint-main-backup-2026-12-28`** | `4b607dc` | Pre-sprint rollback checkpoint tag preserved on GitHub. |

**Production Bundle Hygiene Verified**:
- Zero `.onnx`, `.wasm`, `.bin`, or `.pt` model weight files exist in `dist/` or `public/`.
- Experimental offline speech models remain strictly excluded from the production PWA bundle.

---

## 2. Live Deployed Infrastructure (All Free Tier / AED 0)

| Service | Live URL / Identifier | Active Configuration & Safety State |
| :--- | :--- | :--- |
| **Main Production Web App & API** | `https://learnmalaylah.learnmalaylah.workers.dev` | Cloudflare Worker `learnmalaylah` (Version `2a5494ab-97cd-4a75-8f21-685c61345287`), D1 `learnmalaylah-db`, Firebase `learnmalaylah-85c6b`. `liveRewardedAdsEnabled: false`, `aiSpeaking.enabled: false` (beta allowlist only), `/ads.txt` placeholder (`HTTP 200`). |
| **Isolated AI Speaking API Worker** | `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev` | Cloudflare Worker `learnmalaylah-speaking-lab-api` (`workers/speaking-api/`), native `[ai]` binding (`@cf/openai/whisper-large-v3-turbo`), SQLite Durable Object `QuotaGuardDO`. Health endpoint verified live (`ok: true`, `betaRestricted: true`, `disabled: false`). |
| **Firebase Project** | `learnmalaylah-85c6b` | Spark (Free) plan — Google Sign-In + Email/Password Auth, shared across main app and speaking API JWT verification. |
| **Cloudflare Account ID** | `3ddb499a5adc63d83f23077e65f3fc05` | Workers Free, D1 Free, Durable Objects Free (SQLite), Workers AI Free (10,000 Neurons/day; hard-capped to 8,000 Neurons/day in app). |

---

## 3. Implemented AI Speaking Architecture & Non-Negotiable Protections

### 3.1 Production Online Speaking Stack
- **Model**: `@cf/openai/whisper-large-v3-turbo` via Cloudflare Workers AI native binding (no third-party API key exposed in client).
- **Curriculum**: **44** curated complete-phrase speaking exercises (2–6 words) in `src/curriculum/speakingExercises.ts`, placed at the end of selected lessons across Chapters 1 & 2 after vocabulary introduction, all tagged `reviewStatus: 'REVIEW_REQUIRED'`.
- **Client Recording Pipeline (`src/ai/speech/audio.ts`)**:
  - Explicit user interaction required; microphone tracks stopped immediately on stop/cancel.
  - Restores `navigator.audioSession.type = 'playback'` via `ensurePlaybackAudioSession()` after mic release so iOS lesson audio continues cleanly.
  - Prefers compressed Opus/WebM (`~15 KB` per 5s clip) with AAC/M4A & lightweight WAV fallback.
  - Silence/empty-recording guard before upload.
- **Lesson UI (`src/components/SpeakingExerciseCard.tsx`, `src/components/LessonSpeakingExercise.tsx`)**:
  - Normal & slow reference audio, Record/Stop/Retry, word-by-word encouraging comparison (explicitly distinguished from phoneme-level pronunciation assessment), **Type instead** fallback, and **Skip speaking** button.
  - **Zero heart loss, zero streak penalty, zero blocked progression** on skip, quota exhaustion, mic denial, or offline state.
  - Duplicate speaking XP prevented on retries; 0 XP awarded on skipped exercises.

### 3.2 Enforced Server-Side Safeguards (`workers/speaking-api/wrangler.toml`)
- **Access gate**: Server-side Firebase RS256 JWT verification AND `firebase.sign_in_provider === "google.com"` (`REQUIRE_GOOGLE_PROVIDER = "true"`, `REQUIRE_BETA_ALLOWLIST = "false"`). Guests (`401`) and email/password accounts (`403`) are rejected before inference.
- **Adaptive per-user daily cap**: Default & absolute ceiling **`MAX_USER_ATTEMPTS_PER_DAY = "2"`** (shared across all devices via Firebase `uid` in `QuotaGuardDO`), with rolling 7-day demand forecasting (`workers/speaking-api/src/adaptiveQuota.ts`) locking tomorrow's allowance to `0`, `1`, or `2` at `00:00 UTC` while holding intraday allowance stable unless the global safety cutoff or owner kill switch fires.
- **Global daily budget**: `DAILY_NEURON_LIMIT = "10000"` with `NEURON_RESERVE_RATIO = "0.20"` (**8,000 usable Neurons/day**, leaving >= 2,000 Neurons safety reserve).
- **Concurrency-safe atomic reservation**: SQLite Durable Object (`QuotaGuardDO`) enforces a per-user in-flight lock (`CONCURRENT_REQUEST`), atomically reserves worst-case Neurons before inference, deduplicates (`DEDUP_WINDOW_MS = "15000"`), rate-limits (`MIN_SUBMIT_INTERVAL_MS = "2000"`), reconciles conservatively on completion/failure, and fails closed (`503 QUOTA_UNAVAILABLE`) if storage is unreachable.
- **Pre-inference duration & size validation (`workers/speaking-api/src/audioValidation.ts`)**: Parses WebM EBML, MP4/M4A `mvhd`, and WAV headers **before** calling Workers AI — rejects > `10s` (`MAX_AUDIO_SECONDS = "10"`), > `128 KB` compressed (`MAX_COMPRESSED_AUDIO_BYTES = "131072"`), or > `256 KB` raw (`MAX_AUDIO_BYTES = "262144"`) without consuming any learner attempt or Neurons.
- **Privacy & Owner Analytics**: Zero persistent storage of raw learner audio or transcripts; zero audio/transcript logging; never sends the expected answer as an initial Whisper prompt; aggregated 7-day/30-day metrics & instant kill switch synced with `/#/admin` over Cloudflare's free `SPEAKING_API` Service Binding (`SPEAKING_INTERNAL_KEY`).

---

## 4. Verified Benchmark Summary (Real Measured Results in `ai/results/`)

All benchmarks were executed on the same **40 Malaysian Malay FLEURS clips** (`ms_my`):

| Model / Runtime | FLEURS WER | Median Latency / Speed | Size / Mobile Footprint | Commercial Licensing Status | Decision |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **Cloudflare `@cf/openai/whisper-large-v3-turbo` (Online)** | **9.62%** | **1.86s** end-to-end | **0 MB** client download (~15 KB/clip upload) | OpenAI Whisper MIT + Cloudflare Workers AI commercial terms | **Adopted primary production online provider** |
| **Mesolitica Malaysian Whisper Small v3 (T4 GPU)** | ~11.2% | Fast on T4 GPU; too slow on CPU | ~488 MB (int8) | Requires commercial verification | Research / Colab benchmark only |
| **Mesolitica Malaysian Whisper Base (CPU / T4)** | ~17.8% | Moderate | ~145 MB (int8) | Requires commercial verification | Research / Colab benchmark only |
| **Scicom `Tiny-Malaysian-STT-CTC` (Browser WASM ONNX)** | **16.1%** | `RTF 0.123` (VM Chrome); ~4s load | **57.1 MB** download; +470 MB browser RSS | **Unresolved training-data provenance** (see `docs/AI_PROVENANCE.md`) | **Kept strictly off production bundle** (research branch only) |

---

## 5. Preserved Research, Notebooks & Licensing Artifacts

Kept in the repository for future offline/R&D work (excluded from production PWA build):
- **Colab Notebooks (`notebooks/01..07_*.ipynb`)**: Reproducible GPU benchmarking, quantization, browser ONNX conversion, optional LoRA fine-tuning, pronunciation assessment research, educational image processing, and personalized learning research (`notebooks/README.md`).
- **Benchmark Scripts & JSONs (`ai/asr/`, `ai/results/`)**: Raw measured outputs (`cloudflare-whisper-turbo.json`, `colab-t4-summary.json`, `colab-cpu-tiny-stt-ctc.json`, `browser-memory-*.json`, `learner-suitability.json`).
- **Licensing & Provenance (`docs/AI_PROVENANCE.md`)**: Documents open licensing questions for `Tiny-Malaysian-STT-CTC` and Mesolitica teacher models, plus ready-to-send inquiry email drafts (never sent automatically).
- **Pronunciation Assessment**: Speech-to-text comparison is **never** presented as phoneme-level pronunciation assessment. Azure Speech `ms-MY` Pronunciation Assessment remains documented as a future optional provider (`docs/AI_ROADMAP.md`) once budget/approval permits.

---

## 6. Outstanding Limitations & Pre-Public-Launch Gates

1. **Physical Smartphone Testing Required Before Public Speaking Rollout**:
   - All browser QA so far ran in headless Chromium, Firefox, and simulated Linux WebKit — **not** on physical iPhone/Android hardware.
   - Complete `docs/MOBILE_TESTING_CHECKLIST.md` on a real iPhone (Safari + installed PWA) and Android Chrome (microphone permission, Opus/AAC capture, silent-mode audio playback before/after mic release, offline fallback, and quota exhaustion).
   - Keep `REQUIRE_BETA_ALLOWLIST = "true"` until physical smartphone testing passes.
2. **Owner Admin UID Authorization**:
   - Production `/#/admin` fails closed until you set your real Firebase UID via:
     ```bash
     CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put OWNER_ADMIN_UIDS
     ```
3. **Human Linguistic & Audio Review**:
   - All newly authored Chapters 1–2 exercises and 44 speaking exercises carry `reviewStatus: 'REVIEW_REQUIRED'` until reviewed by a native Malaysian Malay educator (tracked in `docs/CURRICULUM_REVIEW_QUEUE.md`).
4. **Live Rewarded Advertising & Custom Domain**:
   - Kept disabled (`liveRewardedAdsEnabled: false`) while hosted on `*.workers.dev`. Follow `docs/ADVERTISING_SETUP.md` when connecting a custom domain and approved Google Ad Manager account.

---

## 7. Future Maintenance & Main-Chat Operating Runbook

All future work can be managed directly from the main Antigravity chat on `main`:

### Routine Verification Commands
```bash
npm run typecheck
npm run lint
npm run test
npm run curriculum:validate
npm run audio:validate -- --check-dist
```

### Production Main App Build & Deploy
```bash
VITE_ENABLE_SPEAKING_LESSONS=true \
VITE_SPEAKING_API_URL=https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev \
npm run build

CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy --env=""
```

### Speaking API Worker Operations (`workers/speaking-api/`)
- **Deploy speaking worker updates**:
  ```bash
  CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy --config workers/speaking-api/wrangler.toml
  ```
- **Manage beta tester allowlist** (comma-separated emails, never committed to Git):
  ```bash
  CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put BETA_ALLOWLIST_EMAILS --config workers/speaking-api/wrangler.toml
  ```
- **Emergency kill switch (Speaking API)**: Set `EMERGENCY_DISABLE = "true"` in `workers/speaking-api/wrangler.toml` and redeploy, OR toggle **Emergency Disable** in `/#/admin` → **AI & Settings**.
- **Public speaking rollout (ONLY after physical iOS/Android testing passes)**: Set `REQUIRE_BETA_ALLOWLIST = "false"` in `workers/speaking-api/wrangler.toml`, redeploy the speaking worker, and enable Public AI Speaking in `/#/admin`.

---

## 8. Final Private Beta Release Consolidation & Security Gate (2026-12-29)

- **Recovery Tag Created & Pushed**: `pre-final-beta-release-2026-12-29` (`3a9a1f7`), preserving `pre-sprint-main-backup-2026-12-28` (`4b607dc`) and both original research branches (`feature/ai-speaking-integration`, `feature/ai-speech-experiments`).
- **Rewarded Ad Forgery Security Fix**: Audited `POST /api/ads/reward-claim` (`worker/admin.ts`) and `POST /api/hearts/reward` (`worker/index.ts`). Because web GPT rewarded slots do not provide cryptographic Server-Side Verification (SSV), replay protection (`claimId`) alone cannot prove ad completion. Added a server-only `REWARDED_AD_SSV_ENABLED` deployment guard that clamps `liveRewardedAdsEnabled: false` in `GET /api/config/public` and rejects live/rewarded-ad claims with `HTTP 403` until real cryptographic provider SSV is implemented. Free Heart Recovery Practice (`+2` hearts, offline-capable) and 60-minute auto-refill remain fully operational.
- **Final Automated Verification**: `typecheck` (0 errors), `lint` (0 errors), **25/25 Vitest suites (139/139 tests)**, `curriculum:validate` (**312 lessons, 1,614 exercises, 623 vocab**), `audio:validate -- --check-dist` (**352/352 refs, 351 valid MP3s**), and production `vite build` (`2.91s`, zero model weights in `dist/`).

