# LearnMalayLah — Start Here (`docs/START_HERE.md`)

> **Single entry point for any new AI coding assistant (Antigravity, ChatGPT Codex, Claude, Cursor) or local developer.**
> You do **not** need access to any prior conversation or previous remote VM to work on LearnMalayLah. Everything required to understand, verify, modify, and deploy the project lives in this GitHub repository (`learnmalaylah/LearnMalayLah`, branch `main`).

---

## 1. Project Snapshot & Live Infrastructure (AED 0 / Free Tier)

- **What LearnMalayLah Is**: A mobile-first, gamified Malaysian Malay (`ms-MY`) and English (`en-US`) language-learning Progressive Web App (PWA) featuring **Rimau** (original Malayan tiger mascot), the Malaysian Adventure Roadmap, Travel Passport, spaced repetition, dedicated grammar/reading/listening/speaking lessons, optional Firebase accounts, Cloudflare D1 cloud sync, friends, weekly leaderboards, hearts, and a fail-closed Owner Admin Dashboard.
- **Release State**: Stable Private Beta (`v0.9.1-beta`)
- **Zero-Dependency Production Continuity**: The live production site does **not** depend on any Antigravity subscription, Gemini Pro subscription, or active remote VM.

| Component | Identifier / URL | Notes |
| :--- | :--- | :--- |
| **GitHub Repository** | `https://github.com/learnmalaylah/LearnMalayLah` | Canonical branch: `main` |
| **Production Website & API** | `https://learnmalaylah.learnmalaylah.workers.dev` | Cloudflare Worker `learnmalaylah` (auto-deploys from `main` via Cloudflare Workers Builds) |
| **Owner Admin Dashboard** | `https://learnmalaylah.learnmalaylah.workers.dev/#/admin` | Fail-closed (`OWNER_ADMIN_UIDS` Wrangler secret) |
| **Cloudflare D1 Database** | `learnmalaylah-db` (`34a639d8-dbb0-43fe-a2f5-89e16b30d8bb`, APAC) | Accounts, sync, hearts, leaderboards, friends, feedback, runtime config, audio overrides |
| **AI Speaking API Worker** | `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev` | Isolated Workers AI (`@cf/openai/whisper-large-v3-turbo`) + Durable Object `QuotaGuardDO` |
| **Firebase Auth Project** | `learnmalaylah-85c6b` (Spark Free Plan) | Google Sign-In & Email/Password (zero billing) |
| **Cloudflare Account ID** | `3ddb499a5adc63d83f23077e65f3fc05` | Workers Free, D1 Free, Durable Objects Free, Workers AI Free |

### Preserved Git Branches & Rollback Tags
- **`main`**: Production private beta codebase (all curriculum, audio, auth, D1, admin, speaking integration).
- **`feature/ai-speaking-integration`** (`cde75e7`): Preserved AI speaking integration research branch — do not delete.
- **`feature/ai-speech-experiments`** (`23231d2`): Preserved offline/experimental ASR research branch — do not merge or delete.
- **Recovery Tags**: `final-subscription-handoff-2026-12-30` (latest), `speaking-private-beta-auto-2026-12-30` (`cd68aac`), `speaking-v2-2026-12-30` (`c76430f`), `speaking-deterministic-2026-12-30` (`8a41a36`), `gamification-audio-sprint-2026-12-30` (`5ff43a0`), `landing-redesign-2026-12-30` (`4e57b61`), `rewarded-ads-v2-2026-12-30`, `adaptive-ai-speaking-2026-12-30` (`397de1c`), `final-private-beta-ready-2026-12-30`, `release-v0.9.1-beta-ads-2026-12-29` (`5218a4c`), `post-ui-redesign-2026-12-29` (`b9d4dd9`), `stable-private-beta-2026-12-29` (`4d42735`), `pre-final-beta-release-2026-12-29` (`3a9a1f7`), `pre-sprint-main-backup-2026-12-28` (`4b607dc`).

---

## 2. Non-Negotiable Rules (Read `AGENTS.md` First)

1. **AED 0 Budget**: Never add paid APIs, enable billing, or introduce paid SDKs.
2. **Never Commit Secrets**: No API keys, tokens, `.env` files, `.sql` dumps, or user PII in Git.
3. **Authentic Malaysian Malay (`ms-MY`) Only**: Anchor to DBP standard + natural Malaysian everyday speech. **Never** include Indonesian (*Bahasa Indonesia*) comparisons in learner-facing content.
4. **Provisional Content Honesty**: All AI-generated curriculum carries `reviewStatus: 'REVIEW_REQUIRED'` until native Malaysian educator review. Never claim unreviewed content is native-certified.
5. **No Fake AI**: Never disguise deterministic logic or browser `speechSynthesis` as AI.
6. **Curriculum Separate from UI**: All lessons/exercises/vocab live under `src/curriculum/`.
7. **Rewarded Ad Security Gate**: Live rewarded ads (`liveRewardedAdsEnabled`) and `/api/hearts/reward` (`source: "rewarded-ad"`) are hard-blocked server-side unless `REWARDED_AD_SSV_ENABLED="true"` is deployed alongside cryptographic provider Server-Side Verification (SSV). Never bypass or remove this guard.

---

## 3. Complete Feature & Content Inventory

- **Navigation**: 5 primary destinations — `Learn`, `Review`, `Vocabulary` (`My Words`), `Leaderboard`, `Profile` (with Settings, Friends, Speaking Lab, Privacy, Terms, and `/#/admin`).
- **Curriculum**:
  - **2 Published Chapters** (`Chapter 1: Selamat Datang!` Units 1–10; `Chapter 2: Jom Belajar!` Units 11–20; Chapters 3–5 blueprinted in `docs/FUTURE_CURRICULUM_ROADMAP.md` for future Units 21–50).
  - **312 playable lessons** (`157` English → Malay, `155` Malay → English), **1,614 exercises**, **623 vocabulary items** (`REVIEW_REQUIRED`).
  - **40 Grammar lessons**, **40 Read & Understand lessons**, **44 Listen & Learn lessons**, **48 AI Speaking exercises** across 24 lessons (`src/curriculum/speakingExercises.ts`, including Displayed Unit 1 Lesson 4 in both courses: `en-ms-u1-l2b` and `ms-en-u1-l3`).
- **Audio**: **351 verified curriculum MP3 clips** (`201 ms-MY` Kore, `150 en-US` Aoede; 100.0% coverage across 352 references, `0` corrupt, `0` silent) **+ 4 studio-mixed 5s house ad soundtracks** (`public/audio/ads/ad-*.mp3`) **+ 10 original gamification celebration MP3s** (`public/audio/gamification/`, 264 KB total), all cached offline via Workbox.
- **Gamification & Hearts**: Blocking 0-heart modal, `+1` heart per 3 consecutive correct answers, unlimited Private Beta Free Heart Gift (`+2` hearts), `+3` ad reward (max `5`), centralized `GamificationFeedbackProvider` + `GamificationCelebrationOverlay` (daily streak & 3/7/14/30/50/100/365 milestones, 3 heart animations, unit/chapter completion; showcase in `/#/lab`).
- **Animated Cartoon House Test Ads (v2)**: 4 original 5-second articulated-Rimau cartoon spots (`Heart Rescue`, `Discover Malaysia`, `Speak With Confidence`, `Streak Celebration`) in `src/components/ArticulatedRimau.tsx`, `HouseAdStage.tsx`, `RewardedAdModal.tsx`, `rewardedAdStateMachine.ts`, and `src/engine/houseAdAudio.ts` (one-way 7-state machine, zero restart loop, exact-position background pause/resume, discreet mute toggle, synchronized closed captions, zero commercial ad SDKs; previewable at `/#/lab`).
- **Speaking Experience V2 & Private Beta Auto-Tiered Quotas**: Simplified mobile-first speaking card (`LessonSpeakingExercise.tsx`), red/green/info feedback, Web Speech API basic fallback (`webSpeechFallback.ts`, exact `ms-MY`/`en-US`, zero Cloudflare AI calls) when advanced quota is exhausted, and server-authoritative tiered quotas (`privateBetaMode: true` auto-grants **10/day** to all verified Google learners; verified owner gets **30/day**; public launch reverts to **3/day** via `/#/admin` with zero redeploy; `<= 8,000 Neurons/day` hard cap + adaptive throttling).
- **Owner Admin (`/#/admin`)**:
  - **Curriculum**: Full 20-unit filtered CSV export (Course / Chapter / Unit filters, auto-supporting future Chapters 3–5), complete lossless JSON backup (`exportCurriculumJsonBackup`), non-destructive CSV draft/publish/rollback (`applyPublishedCurriculumOverlay` preserves `code-managed-preserved` advanced exercises verbatim without corrupting learner progress).
  - **Audio**: Play Normal/Slow, detect missing refs, upload `<= 128 KB` replacement recordings directly to D1 (`audio_overrides`) without Gemini TTS, and revert anytime.
  - **Users / Hearts / Ads / AI / Feedback / Maintenance Mode**: Search users, server-enforced suspension (`403`), preview tier toggles, heart rules, live **AI Speaking Analytics & Adaptive Quota** (7-day & 30-day history, tomorrow forecast, `privateBetaMode` toggle, Public `0–3` / Beta `0–10` / Owner `0–30` ceilings, `<= 8,000 Neurons/day` cap, adaptive toggle, immediate kill switch), feedback triage, and maintenance mode.


---

## 4. Architecture Map & Key Files

| Area | Primary Paths |
| :--- | :--- |
| **Frontend Entry & Routing** | `src/App.tsx`, `src/main.tsx`, `src/context/AppContext.tsx`, `src/context/AuthContext.tsx` |
| **Curriculum Data & Overlay** | `src/curriculum/index.ts`, `src/curriculum/chapters.ts`, `src/curriculum/speakingExercises.ts`, `src/curriculum/audioManifest.ts` |
| **Learning & Admin Engines** | `src/engine/progression.ts`, `src/engine/evaluator.ts`, `src/engine/srs.ts`, `src/engine/curriculumImport.ts`, `src/engine/speech.ts`, `src/engine/platformApi.ts` |
| **Local-First Storage** | `src/storage/db.ts` (IndexedDB + pre-migration backups + conflict-safe sync queue) |
| **Main Cloudflare Worker + D1** | `worker/index.ts`, `worker/admin.ts`, `worker/auth.ts`, `migrations/0001..0005*.sql`, `wrangler.toml` (binds `SPEAKING_API` service) |
| **Isolated AI Speaking Worker** | `workers/speaking-api/src/index.ts`, `workers/speaking-api/src/quota.ts`, `workers/speaking-api/src/adaptiveQuota.ts`, `workers/speaking-api/src/auth.ts`, `workers/speaking-api/wrangler.toml` |
| **Scripts & Validators** | `scripts/curriculum/validate.mjs`, `scripts/audio/validate.mjs`, `scripts/audio/generate.mjs` |

---

## 5. Environment Variables & Credentials (Names Only — Never Commit Values)

### Public Frontend Build Variables (`.env.example`)
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` — Public Firebase web config (`learnmalaylah-85c6b`; browser key restricted in Google Cloud Console to `learnmalaylah.learnmalaylah.workers.dev/*`).
- `VITE_API_BASE_URL` — Leave blank in production (same-origin Worker).
- `VITE_ENABLE_SPEAKING_LESSONS` (defaults to `true` in `src/ai/flags.ts`), `VITE_SPEAKING_API_URL` (defaults to `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev`).
- Feature flags: `VITE_FLAG_ACCOUNTS`, `VITE_FLAG_GOOGLE_AUTH`, `VITE_FLAG_EMAIL_AUTH`, `VITE_FLAG_CLOUD_SYNC`, `VITE_FLAG_LEADERBOARD`, `VITE_FLAG_HEARTS`, `VITE_FLAG_SIMULATED_ADS`, `VITE_FLAG_LIVE_ADS=false`, `VITE_FLAG_PREMIUM_UI=false`.

### Server-Side / CLI Credentials (Re-Provision in Any New Dev Environment Only When Needed)
| Variable / Secret | Where It Lives | Purpose |
| :--- | :--- | :--- |
| `CLOUDFLARE_API_TOKEN` | Dev terminal / secret manager (never Git) | Only needed for manual `wrangler deploy`, D1 SQL migrations, or setting Wrangler secrets. Create scoped token (`Workers Scripts: Edit`, `D1: Edit`, `Account Settings: Read`) in Cloudflare Dashboard. |
| `CLOUDFLARE_ACCOUNT_ID` | `3ddb499a5adc63d83f23077e65f3fc05` | Targets the existing Cloudflare account. |
| `OWNER_ADMIN_UIDS` | Cloudflare Worker secret (`learnmalaylah`) | Comma-separated Firebase UIDs authorized for `/api/admin/*` and `/#/admin`. |
| `SPEAKING_INTERNAL_KEY` | Cloudflare Worker secret (`learnmalaylah` + `learnmalaylah-speaking-lab-api`) | Shared random secret authenticating free Cloudflare Service Binding calls (`/internal/analytics`, `/internal/controls`) between the two Workers. Never commit to Git. |
| `REWARDED_AD_SSV_ENABLED` | Cloudflare Worker secret (unset / `false`) | Hard-blocks live rewarded ads until cryptographic SSV is built. |
| `GEMINI_API_KEY` | Cloud CLI only (optional) | Only needed if generating brand-new Kore/Aoede TTS MP3s via `scripts/audio/generate.mjs`. Not needed for running or deploying the app. |

---

## 6. Local Setup, Verification & Deployment Commands

### Fresh Checkout Setup (macOS / Linux / New Cloud VM)
Requires **Node.js 22+** and **npm**.
```bash
git clone https://github.com/learnmalaylah/LearnMalayLah.git
cd LearnMalayLah
npm ci
```

### Mandatory Verification Suite (Run Before Every Commit)
```bash
npm run typecheck
npm run lint
npm run test
npm run curriculum:validate
npm run build
npm run audio:validate -- --check-dist
```

### Deploy & Rollback
- **Automatic Deploy**: Pushing verified commits to `origin/main` triggers Cloudflare Workers Builds automatically for the main worker.
- **Manual Deploy / Speaking Worker**: `npx wrangler deploy --config workers/speaking-api/wrangler.toml` (speaking worker) and `npx wrangler deploy --env=""` (main worker). See `docs/OWNER_MANUAL.md` Section 4.
- **Instant Rollback**: `CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler rollback`.

---

## 7. Known Limitations, Risks & Outstanding Owner-Only Tasks

1. **Authorize Owner UID**: Sign in at `/#/admin`, copy your UID from the `403` screen, and set `OWNER_ADMIN_UIDS` via `wrangler secret put OWNER_ADMIN_UIDS` (walkthrough in `docs/OWNER_TESTING_CHECKLIST.md`).
2. **Physical Smartphone & Cross-Engine Testing**: Automated & live QA ran in Chromium (desktop + mobile); Firefox, WebKit/Safari, and physical iPhone/Android hardware testing (especially Safari mic capture, iOS silent switch, Google Sign-In cross-device speaking quota sync, and audio session recovery) remain owner-only (`docs/OWNER_TESTING_CHECKLIST.md`, `docs/MOBILE_TESTING_CHECKLIST.md`).
3. **Native Malaysian Linguistic & Audio Review**: All 312 lessons / 623 vocab items remain `REVIEW_REQUIRED` (`docs/CURRICULUM_REVIEW_QUEUE.md`, `/#/audio-review`).
4. **Advertising Activation Gate**: Client-side replay protection cannot prove ad completion. Keep `liveRewardedAdsEnabled=false` until custom domain + Google Ad Manager approval + cryptographic SSV are implemented (`docs/ADVERTISING_SETUP.md`).
5. **Legal Review**: Draft Privacy Policy (`src/pages/PrivacyPage.tsx`) and Terms (`src/pages/TermsPage.tsx`) require owner & legal review before public launch (`docs/PRIVACY_AND_LEGAL_READINESS.md`, `docs/PUBLIC_LAUNCH_CHECKLIST.md`).
6. **Dev-Only Dependency Advisories**: `npm audit --omit=dev` reports `0` production vulnerabilities; 4 moderate dev-only advisories sit inside `vite-plugin-pwa@2.0.0` → `workbox-build` → `glob`/`minimatch` (zero runtime exposure; wait for upstream `vite-plugin-pwa` update rather than `--force` downgrading).

---

## 8. Documentation Reading Order

1. `AGENTS.md` — Mandatory rules & guardrails
2. `docs/START_HERE.md` — This file (single onboarding entry point)
3. `NEXT_TASK.md` — Latest checkpoint counts, recovery tags (`final-private-beta-ready-2026-12-30`), and immediate owner actions
4. `docs/OWNER_TESTING_CHECKLIST.md` & `docs/OWNER_MANUAL.md` — Step-by-step owner test guide + operating `/#/admin`, Firebase, Cloudflare, backups, deploy & rollback
5. `docs/FUTURE_CURRICULUM_ROADMAP.md` — Detailed Chapters 3–5 (Units 21–50, A2–B1 targets) curriculum expansion blueprint
6. `docs/MARKETING_LAUNCH_KIT.md` & `docs/PRIVATE_BETA_TESTER_GUIDE.md` — EN/BM promotional copy, social captions, outreach templates, and beta tester onboarding
7. `docs/CURRICULUM_AND_QA_AUDIT_2026_12_29.md` & `docs/PRIVACY_AND_LEGAL_READINESS.md` — Independent curriculum/QA audit and legal gap review
8. `docs/FREE_TIER_OPTIMIZATION.md` & `docs/AI_FINAL_HANDOFF.md` — AED 0 quota ceilings, caching, and AI speaking architecture
9. `docs/ADVERTISING_SETUP.md` & `docs/PUBLIC_LAUNCH_CHECKLIST.md` — Monetization security & public launch gates
