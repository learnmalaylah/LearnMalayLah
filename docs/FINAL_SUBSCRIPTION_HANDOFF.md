# LearnMalayLah — Final Subscription Preservation & Fresh-Agent Handoff (`docs/FINAL_SUBSCRIPTION_HANDOFF.md`)

> **Date**: 2026-12-30  
> **Release Baseline**: `v0.9.1-beta` (`main` branch, live production code commit `cd68aac` + this handoff doc commit)  
> **Final Recovery Tag**: `final-subscription-handoff-2026-12-30`  
> **Incremental Cost**: **AED 0** (100% Free Tier — zero paid APIs, zero billing, live ads & payments disabled)

This document is the **complete, self-contained handoff** so that **any** new AI coding assistant (a new Antigravity account, ChatGPT Codex, Claude, Cursor) or local developer can immediately pick up LearnMalayLah with **zero access to prior conversations**.

---

## 1. Live Production Infrastructure & Identifiers (Zero Secrets Recorded)

The live production app does **not** depend on any Antigravity account, Google AI Pro subscription, or remote dev VM.

| Resource | Name / Identifier | Live URL / Region | Free-Tier Safeguards |
| :--- | :--- | :--- | :--- |
| **GitHub Repository** | `learnmalaylah/LearnMalayLah` | `https://github.com/learnmalaylah/LearnMalayLah` | Canonical branch `main`; 5 preserved branches; 14+ recovery tags |
| **Cloudflare Account** | `3ddb499a5adc63d83f23077e65f3fc05` | Global Edge | Workers Free, D1 Free, Durable Objects Free (SQLite), Workers AI Free |
| **Main App & API Worker** | `learnmalaylah` | `https://learnmalaylah.learnmalaylah.workers.dev` | Version `3afd16f6-d8ac-4573-b0bb-811fd32fb3c5` (`v0.9.1-beta (cd68aac)`), auto-deploys from `main` |
| **Owner Admin Dashboard** | `/#/admin` | `https://learnmalaylah.learnmalaylah.workers.dev/#/admin` | Fail-closed until `OWNER_ADMIN_UIDS` secret is set |
| **Cloudflare D1 Database** | `learnmalaylah-db` (`34a639d8-dbb0-43fe-a2f5-89e16b30d8bb`) | APAC (`v3-prod`) | Schema migrations in `migrations/0001..0005*.sql`; zero plaintext emails |
| **Isolated AI Speaking Worker** | `learnmalaylah-speaking-lab-api` | `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev` | Version `1bbaa6df-0bc9-40c8-bb42-0cd202975bf5`; `@cf/openai/whisper-large-v3-turbo` + `QuotaGuardDO` (`8,000 Neurons/day` hard cap, >= 20% reserve) |
| **Firebase Auth Project** | `learnmalaylah-85c6b` | Spark Free Plan (50k MAU) | Google Sign-In + Email/Password; shared RS256 JWKS verification on both Workers |

### Preserved GitHub Branches
- **`main`**: Canonical production codebase.
- **`feature/ai-speaking-integration`** (`cde75e7`): Historical speaking integration branch (100% merged into `main`).
- **`feature/ai-speech-experiments`** (`23231d2`): Preserved offline ONNX/WASM ASR research & Colab benchmarks — **do not merge into `main`**.
- **`feature/animated-house-ads`** (`c7c925a`) & **`feature/ui-beta-refinement`** (`c2a637d`): Preserved historical sprint branches.

---

## 2. Complete Implementation & Feature History

- **Curriculum (2 Published Chapters, 20 Units/course)**:
  - **312 playable lessons** (`157` EN→MS, `155` MS→EN), **1,614 exercises**, **623 vocabulary items** (all `reviewStatus: 'REVIEW_REQUIRED'`, zero Indonesian comparisons).
  - **40 Grammar**, **40 Read & Understand**, **44 Listen & Learn**, and **48 AI Speaking exercises** across 24 lessons (including Displayed Unit 1 Lesson 4 in both courses: `en-ms-u1-l2b` *"Saying Where You Live"* and `ms-en-u1-l3` *"Perkataan Harian Penting"*).
  - **Chapters 3–5 Roadmap** (Units 21–50, A2–B1 learning targets) blueprinted in `docs/FUTURE_CURRICULUM_ROADMAP.md` (not yet published).
- **Audio Assets (100% Validated, Bundled & Offline-Cached)**:
  - **351 curriculum MP3s** (`201` Kore `ms-MY`, `150` Aoede `en-US`, 100% coverage across 352 refs, `0` corrupt/silent).
  - **4 house ad soundtracks** (`public/audio/ads/ad-*.mp3`, original music + SFX + Aoede voice-over).
  - **16 gamification celebration MP3s (Celebration Experience V3)** (`public/audio/gamification/`, 452 KB total — including `lesson-complete`, `lesson-perfect`, `streak-legend`, `speaking-milestone`, `achievement-unlock`, and `passport-stamp`).
  - Zero runtime TTS billing; generation scripts preserved in `scripts/audio/`.
- **Personalized Learning, Real-Life Practice & Daily Quests**:
  - Deterministic local Smart Review (`src/engine/smartReview.ts`) + Dashboard recommendation banner + categorized mistake diagnostics (`evaluator.ts`).
  - **12 interactive branching Real-Life Practice scenarios** (6 EN→MS + 6 MS→EN, all `REVIEW_REQUIRED`, zero Indonesian comparisons) in `src/curriculum/realLifeScenarios.ts` + `RealLifePracticeSession.tsx`.
  - Casual (5m) / Regular (10m) / Committed (15m) daily goals & 3 achievable daily quests (`src/engine/dailyQuests.ts`, `DailyQuestsCard.tsx`, zero mic/ad requirements, idempotent claims).
  - **51 Malaysian vocabulary illustrations** (`ILLUSTRATION_CATALOG`) and extended Rimau learning companion reactions (`rimauStates.ts`, `rimauCompanion.ts`).
- **Practical Learning & Travel Companion (`practical-travel-companion-2026-12-30`)**:
  - **Optional Placement Assessment (`/placement`)**: Available in Onboarding & Profile; draws real vocabulary, grammar, reading/dialogue, and listening items from existing curriculum; recommends starting unit with honest non-CEFR disclaimer; grants zero XP/lessons/streaks/stamps/seals; preserves guest Unit 1 restrictions.
  - **Offline Travel Phrasebook (`/phrasebook`) & Malaysian Culture & Etiquette (`/culture`)**: **104 Malaysian Malay phrases** across 8 categories (favourites, normal/slow audio reusing bundled MP3s, Cache Storage offline audio download) + **9 illustrated cultural cards** (all `REVIEW_REQUIRED`, zero Indonesian comparisons); guest-accessible without login.
  - **Personal Vocabulary Notebook (`/vocabulary`)**: Saved/favourite words, personal collections, search & filters, illustrated flashcards, direct Smart Review difficult-word practice, and safe CSV/JSON export.
  - **Interactive Destination Guide (`DestinationGuideModal.tsx`)**: Optional modal from unit headers and Profile Travel Passport stamps reusing `RoadmapScenery` + `PassportStamp` + local foods/phrases/cultural facts.
  - **Owner Beta Insights (`worker/admin.ts` + `AdminPage.tsx`)**: Privacy-conscious aggregated 7d lesson starts/completions, daily quest participation, heart recoveries & ad-preview claims, commonly missed exercises, difficult topics, and beta feedback trends (zero PII, zero stored recordings).
- **Minimalist Mobile-First Landing Page (`4e57b61`)**:
  - Clean hero with Rimau, clear value props, 3-step how-it-works, honest mission, discreet footer, and direct **"Continue Learning"** for returning/signed-in learners.
- **Full-Screen Articulated-Rimau House Test Ads (v2)**:
  - 4 original 5-second spots (`Heart Rescue`, `Discover Malaysia`, `Speak With Confidence`, `Streak Celebration`) in `ArticulatedRimau.tsx`, `HouseAdStage.tsx`, `RewardedAdModal.tsx`, `rewardedAdStateMachine.ts`, and `houseAdAudio.ts`.
  - One-way 7-state machine prevents completion restart loops, supports retry with same `transactionId`, pauses countdown/animation/audio on backgrounding, includes discreet mute + closed captions, and loads **0 commercial ad SDKs**.
- **Enhanced Gamification & Heart Rules (`5ff43a0`)**:
  - Reaching `0` hearts blocks in-progress lesson progression and opens `HeartsModal` (`allowFinishInProgressLessonAtZero: false`).
  - `+1` heart every 3 consecutive first-pass correct answers; unlimited Private Beta Free Heart Gift (`+2` hearts); `+3` rewarded house ad (max `5`).
  - Centralized `GamificationFeedbackProvider` + `GamificationCelebrationOverlay` (daily streak & 3/7/14/30/50/100/365 milestones, 3 distinct heart recovery animations, unit/chapter completion; safe preview showcase in `/#/lab`).
- **Speaking Experience V2, Dual Recognition & Private Beta Auto-Tiered Quotas (`8a41a36`, `c76430f`, `cd68aac`)**:
  - Synchronous deterministic speaking placement at `startLesson()` for Google-authenticated learners; exercises stay visible when quota is exhausted with **Type instead** and **Skip speaking** (0 heart penalty).
  - Clean single-card UI (`LessonSpeakingExercise.tsx`), distinct red (`"Not quite! Try again."` + word diffs), green (recognized), and neutral info (mic/silence/network) states.
  - **Basic Web Speech API Fallback** (`src/ai/speech/webSpeechFallback.ts`): exact `ms-MY` / `en-US`, prefers on-device where supported, explicit user consent, zero Cloudflare AI calls, offered when advanced Whisper quota is exhausted.
  - **Tiered Server-Authoritative Quotas (`QuotaGuardDO`)**:
    - While `privateBetaMode` is ON (default `true`): **every verified Google learner automatically gets up to 10 advanced attempts/day** (no individual allowlisting required).
    - Verified Owner (`OWNER_ADMIN_UIDS`): up to **30/day**.
    - Toggling `privateBetaMode` OFF in `/#/admin` syncs live to `QuotaGuardDO` (zero redeploy) and reverts ordinary Google learners to **3/day** (configurable `0–3`).
    - Guests & email-only accounts remain excluded from advanced Cloudflare Whisper inference.
    - Hard **8,000-Neuron/day** global cap, rolling 7-day adaptive throttling, 10s audio header validation, atomic in-flight lock, and emergency kill switch all enforced.
- **Owner Admin Dashboard (`/#/admin`) & Security**:
  - 7 tabs (Overview, Users, Curriculum CSV/JSON export/draft/publish/rollback, Audio `<= 128 KB` overrides, Hearts & Ads, AI Speaking Analytics & Controls, Feedback).
  - Server-side `REWARDED_AD_SSV_ENABLED` guard hard-blocks live rewarded ad claims (`403`) until cryptographic SSV is implemented.

---

## 3. Environment Variables & Secrets (Names Only — Zero Values Stored)

- **Public Frontend Build Variables (`.env.example`)**: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_API_BASE_URL`, `VITE_ENABLE_SPEAKING_LESSONS`, `VITE_SPEAKING_API_URL`, `VITE_FLAG_*`.
- **Cloudflare Worker Secrets (set via Cloudflare Dashboard or `wrangler secret put` — NEVER commit)**:
  - `learnmalaylah`: `SPEAKING_INTERNAL_KEY` (already set), **`OWNER_ADMIN_UIDS` (owner action needed)**, `REWARDED_AD_SSV_ENABLED` (keep unset until SSV is built).
  - `learnmalaylah-speaking-lab-api`: `SPEAKING_INTERNAL_KEY` (already set), `BETA_TESTER_EMAILS` (set; optional while `privateBetaMode` is ON), **`OWNER_ADMIN_UIDS` (owner action needed)**, optional `BETA_TESTER_UIDS`.
- **Local CLI Only (optional)**: `CLOUDFLARE_API_TOKEN` (for manual deploy/secrets/D1 export), `GEMINI_API_KEY` (only if generating new TTS MP3s).

---

## 4. Exact Verification, Deploy, Rollback & Private Backup Commands

Requires **Node.js 22+** and **npm** (verified on Node `v22.23.5` / npm `12.2.2` via fresh `git clone` + `npm ci`).

```bash
# 1. Install dependencies (fresh checkout)
npm ci

# 2. Mandatory 6-step verification suite (run before every commit)
npm run typecheck
npm run lint
npm run test
npm run curriculum:validate
npm run build
npm run audio:validate -- --check-dist

# 3. Deploy Main App + API Worker (or push to origin/main for Cloudflare auto-build)
VITE_ENABLE_SPEAKING_LESSONS=true \
VITE_SPEAKING_API_URL=https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev \
npm run build
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy --env=""

# 4. Deploy Isolated AI Speaking Worker
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler deploy --config workers/speaking-api/wrangler.toml

# 5. Instant Cloudflare Worker Rollback
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler rollback

# 6. Private Production D1 Database Backup (run locally ONLY — NEVER commit .sql to Git!)
CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 \
  npx wrangler d1 export learnmalaylah-db --remote \
  --output="$HOME/Desktop/learnmalaylah-private-d1-backup-$(date +%F).sql"
```

---

## 5. Unresolved Limitations & Owner-Only Actions

1. **Activate `OWNER_ADMIN_UIDS` on BOTH Workers** (2 minutes, Cloudflare Dashboard → Workers & Pages → Settings → Variables and Secrets):
   - Sign in with Google on `https://learnmalaylah.learnmalaylah.workers.dev`, copy your UID from Firebase Console (`learnmalaylah-85c6b`), and set secret `OWNER_ADMIN_UIDS` to that exact UID on both `learnmalaylah` and `learnmalaylah-speaking-lab-api`.
2. **Physical Smartphone Testing (Not Performed in Cloud)**:
   - All automated checks ran in Vitest/JSDOM and simulated Linux browsers. **Physical iPhone (Safari + installed iOS PWA) and Android Chrome testing** remains owner-only (`docs/OWNER_TESTING_CHECKLIST.md`) — especially iOS silent-mode audio after microphone release, Web Speech API fallback on Safari/Chrome, Google Sign-In popup/redirect inside standalone iOS PWA, and offline airplane-mode playback.
3. **Human Linguistic & Audio Review**:
   - All 312 lessons / 623 vocab / 48 speaking exercises remain `reviewStatus: 'REVIEW_REQUIRED'` (`docs/CURRICULUM_REVIEW_QUEUE.md`, `/#/audio-review`). Never claim native certification or official CEFR certification.
4. **Legal & Pre-Public-Launch Gate**:
   - Draft `PrivacyPage.tsx` and `TermsPage.tsx` require owner & qualified legal review (`docs/PRIVACY_AND_LEGAL_READINESS.md`, `docs/PUBLIC_LAUNCH_CHECKLIST.md`).
   - Live rewarded ads and payments must remain OFF until custom domain + `ads.txt` + Google Ad Manager approval + **cryptographic SSV** (`REWARDED_AD_SSV_ENABLED="true"`).
5. **Known Dev-Only Advisory Note**:
   - `npm audit --omit=dev` has `0` production vulnerabilities. 4 moderate dev-only advisories sit inside `vite-plugin-pwa@2.0.0` → `workbox-build` (zero runtime exposure; wait for upstream update).
   - `scripts/audio/pipeline.test.mjs` can occasionally hit the default 5s timeout under heavy parallel CPU load; re-running `npm run test` passes cleanly.

---

## 6. Dedicated Fresh-Agent Resume Prompts (Copy-Paste Ready)

### Prompt A — For a New Antigravity Account
> You are continuing development on **LearnMalayLah** (`https://github.com/learnmalaylah/LearnMalayLah`, branch `main`). You have no prior chat history, and everything you need is in the repository.
>
> **First, read these files in order before proposing or changing anything:**
> 1. `AGENTS.md` (strict non-negotiable guardrails)
> 2. `docs/FINAL_SUBSCRIPTION_HANDOFF.md`
> 3. `docs/START_HERE.md`
> 4. `NEXT_TASK.md`
> 5. `docs/DECISIONS.md` and `docs/STATUS.md`
>
> **Non-negotiable constraints:**
> - Maintain strictly **AED 0** expenditure (no paid APIs, no billing, keep live ads and payments disabled).
> - Never commit secrets, Firebase UIDs, tester emails, `.env`, or `.sql` dumps.
> - Teach authentic Malaysian Malay (`ms-MY`, DBP-anchored) directly with **zero Indonesian comparisons** in learner-facing content.
> - Keep all unreviewed curriculum tagged `reviewStatus: 'REVIEW_REQUIRED'` and preserve the server-side `REWARDED_AD_SSV_ENABLED` security guard and `8,000-Neuron/day` AI speaking cap.
> - Run all 6 verification gates (`npm run typecheck`, `npm run lint`, `npm run test`, `npm run curriculum:validate`, `npm run build`, `npm run audio:validate -- --check-dist`) before committing.
>
> **My goal for this session is:** `<describe your bug fix, Chapters 3–5 unit, or improvement here>`

### Prompt B — For ChatGPT Codex
> Repository: `learnmalaylah/LearnMalayLah` (branch `main`, Node.js 22+, `npm ci`).
>
> Before writing any code, inspect `AGENTS.md`, `docs/FINAL_SUBSCRIPTION_HANDOFF.md`, `docs/START_HERE.md`, and `NEXT_TASK.md` to understand the dual-Worker Cloudflare architecture (`learnmalaylah` + `learnmalaylah-speaking-lab-api`), D1 schema, curriculum structure (`src/curriculum/`), Speaking Experience V2 (`privateBetaMode` auto 10/day Google quota, 30/day owner, 3/day public, 8,000-Neuron cap), and gamification/heart rules.
>
> Follow all guardrails in `AGENTS.md`: AED 0 budget, zero secrets in Git, authentic Malaysian Malay (`ms-MY`) with no Indonesian comparisons in learner UI, `reviewStatus: 'REVIEW_REQUIRED'` for new curriculum, and keep `liveRewardedAdsEnabled: false` + `REWARDED_AD_SSV_ENABLED` server guard intact.
>
> After implementing changes, run the full 6-step verification suite (`npm run typecheck && npm run lint && npm run test && npm run curriculum:validate && npm run build && npm run audio:validate -- --check-dist`), report exact pass/fail results, and prepare a clean commit/PR on a feature branch targeting `main`.
>
> **Task:** `<describe your specific task here>`
