# LearnMalayLah — Start Here (`docs/START_HERE.md`)

> **The single definitive entry point** for any new AI coding assistant (a new Antigravity account, ChatGPT Codex, Claude, Cursor) or human developer.
> You do **not** need any previous conversation, remote VM, or Antigravity/Google AI Pro subscription. Everything needed to understand, verify, change, deploy and roll back the app is in this repository (`https://github.com/learnmalaylah/LearnMalayLah`, branch `main`).
>
> **Last reconciled:** 2026-12-30 (final subscription handoff). Where any older document disagrees with this file, **this file and `docs/FINAL_SUBSCRIPTION_HANDOFF.md` win**.

---

## 0. Reading order (30 minutes)

1. `AGENTS.md` — non-negotiable guardrails (AED 0, no secrets, authentic `ms-MY`, `REVIEW_REQUIRED`, no fake AI, no punitive hearts, SSV gate).
2. **This file** — architecture, inventory, commands, limitations.
3. `docs/FINAL_SUBSCRIPTION_HANDOFF.md` — final checkpoint (commits, deployed versions, backups, test results, unresolved issues, owner/native-review tasks, copy-paste prompts).
4. `NEXT_TASK.md` — short "what to do next" list.
5. `docs/OWNER_MANUAL.md` + `docs/OWNER_TESTING_CHECKLIST.md` — operate `/#/admin`, deploy, rollback, backups, test on phones.
6. Only if touching that area: `docs/ARCHITECTURE.md`, `docs/CURRICULUM.md`, `docs/DESIGN_SYSTEM.md`, `docs/DATABASE_ARCHITECTURE.md`, `docs/AI_FINAL_HANDOFF.md` (speaking), `docs/FREE_TIER_OPTIMIZATION.md`, `docs/ADVERTISING_SETUP.md` / `docs/HEARTS_AND_ADS.md`, `docs/AUTHENTICATION_SETUP.md`, `docs/FUTURE_CURRICULUM_ROADMAP.md`, `docs/DECISIONS.md` (ADRs), `docs/STATUS.md` (history).

Historical/narrative-only docs (do not treat as instructions): `docs/STATUS.md` older sections, `docs/ACCOUNT_MIGRATION.md`, `docs/BETA_READINESS_AUDIT.md`, `docs/FULL_QA_STRESS_TEST_REPORT.md`, `docs/CURRICULUM_AND_QA_AUDIT_2026_12_29.md`, `docs/HANDOFF_AI_SPEAKING.md`.

---

## 1. What LearnMalayLah is

A mobile-first, local-first, gamified PWA that teaches **authentic Malaysian Malay (`ms-MY`, DBP-anchored)** to English speakers and **English (`en-US`)** to Malay speakers, with an original Malayan-tiger guide, **Rimau**. React 19 + Vite + TypeScript, vanilla CSS design tokens, IndexedDB for guest/offline progress, Cloudflare Workers (+D1) for optional accounts/sync, Firebase Auth, and a separate Cloudflare Worker for adaptive AI speaking. **Incremental cost: AED 0** (all free tiers; no billing enabled anywhere).

**Release state:** Private Beta (`v0.9.1-beta` lineage). Live rewarded ads and payments are **OFF**. All curriculum is **`REVIEW_REQUIRED`** (never native-certified).

---

## 2. Live infrastructure (identifiers only — no secret values anywhere in Git)

| Component | Identifier | Notes |
| :--- | :--- | :--- |
| GitHub repo | `learnmalaylah/LearnMalayLah` | `main` canonical; research/sprint branches preserved (see §9) |
| Private marketing repo | `learnmalaylah/learnmalaylah-marketing-studio` | Videos/flashcards/editable specs. **Not** part of the app repo |
| Cloudflare account | `3ddb499a5adc63d83f23077e65f3fc05` | Workers Free, D1 Free, Durable Objects (SQLite) Free, Workers AI Free |
| Main Worker (static PWA + API + admin) | `learnmalaylah` → `https://learnmalaylah.learnmalaylah.workers.dev` | `wrangler.toml`; serves `dist/` as assets, `/api/*` via `worker/index.ts`; service binding `SPEAKING_API` |
| Speaking Worker | `learnmalaylah-speaking-lab-api` → `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev` | `workers/speaking-api/wrangler.toml`; Workers AI `@cf/openai/whisper-large-v3-turbo` + Durable Object `QuotaGuardDO` |
| D1 | `learnmalaylah-db` (`34a639d8-dbb0-43fe-a2f5-89e16b30d8bb`, APAC) | Binding `DB`; migrations in `migrations/` |
| Firebase Auth | project `learnmalaylah-85c6b` (Spark) | Google Sign-In + Email/Password; JWTs verified server-side (RS256 JWKS) by **both** Workers |
| CI/CD | Cloudflare **Workers Builds** on the `learnmalaylah` Worker | Every push to `main` triggers a build + deploy (including docs-only pushes). Build config lives in the Cloudflare dashboard, not in Git |

Live deployed versions at handoff are recorded in `docs/FINAL_SUBSCRIPTION_HANDOFF.md` §2 (they change with every push to `main`; use `npx wrangler deployments list --name learnmalaylah` for current truth).

> **Important operational fact:** the production app does not bake in `VITE_ENABLE_SPEAKING_LESSONS` / `VITE_SPEAKING_API_URL` from the Cloudflare build. It does not need to: `src/ai/flags.ts` defaults speaking **on** (`!== "false"`) and the production speaking Worker URL is the in-code default. If you ever change either default, you will silently change what Cloudflare auto-builds ship. Manual deploys should still pass the explicit env vars (§6).

---

## 3. Product inventory (what exists at `main`)

**Curriculum** (`src/curriculum/`, typed data only — never in React components)
- 2 published chapters (Ch.1 *Selamat Datang!* Units 1–10, Ch.2 *Jom Belajar!* Units 11–20) × 2 courses (**EN→MS** 157 lessons, **MS→EN** 155 lessons) = **312 lessons, 20 units/course, 1,614 exercises, 623 vocabulary items**. Includes 40 Grammar, 40 Read & Understand, 44 Listen & Learn lessons and **48 AI-speaking exercises** in 24 lessons.
- Chapters 3–5 (Units 21–50, A2–B1) are a **roadmap only** (`docs/FUTURE_CURRICULUM_ROADMAP.md`) — not built.
- **12 branching Real-Life Practice scenarios** (6 per course: mamak, market, directions, hotel, meeting someone, everyday help) — `realLifeScenarios.ts`.
- **104-phrase Travel Phrasebook** in 8 categories (`travelPhrasebook.ts`), **9 Culture & Etiquette cards** (`cultureCards.ts`), 51+ vocabulary illustrations (`illustrations.ts`).
- Audio: **351 curriculum MP3s** (201 `ms-MY` Kore + 150 `en-US` Aoede) in `public/audio/{ms-MY,en-US}`, **4 house-ad soundtracks** (`public/audio/ads`), **16 celebration/gamification tracks** (`public/audio/gamification`), 1 sample. Pre-generated; zero runtime TTS cost. Generation scripts: `scripts/audio/`.

**Learning engine** (`src/engine/`): progression, evaluator with categorized diagnostic explanations for wrong answers, SRS + deterministic **Smart Review** (`smartReview.ts`, dashboard recommendation, no paid AI), daily goals (5/10/15 min) and 3 daily quests (`dailyQuests.ts`), optional **Placement assessment** (`placementAssessment.ts`, `/placement`: recommendation only — grants **no** XP/lessons/streaks/stamps/seals; unit unlock override only when signed in), Travel Passport stamps + chapter seals, Destination Guide modal, Personal Vocabulary Notebook (favourites, collections, flashcards, CSV/JSON export on `/vocabulary` & `/reference`).

**Hearts & rewards:** max 5 hearts; reaching 0 opens `HeartsModal` (no lock-out from the app — learners recover via `/practice-hearts`, +1 per 3 consecutive first-pass correct answers, the unlimited free **Private Beta Heart Gift** (+2), or **+3 via a house test ad**, max 5 ads/day). Mistakes never lock learners out of the course (AGENTS.md rule 7). Four full-screen animated Rimau **house test ads** (5 s; one-way 7-state machine; zero ad SDKs).

**Celebration Experience V3:** `gamificationCoordinator.ts`, `GamificationFeedbackContext.tsx`, `GamificationCelebrationOverlay.tsx`, `gamificationAudio.ts` — streak milestones 3/7/14/30/50/100/365 (fire only after a real streak increase), lesson-complete/perfect variants, heart-recovery animations, 16 original audio tracks. Preview in `/#/lab`.

**AI speaking:** Google-authenticated learners only. Server-authoritative quotas in `QuotaGuardDO`: **public 3/day, private-beta Google learner 10/day (while `privateBetaMode` ON), owner 30/day**, all runtime-configurable from `/#/admin` with no redeploy; adaptive rolling-7-day throttling; **hard 8,000-Neuron/day global cap with ≥20 % reserve**; atomic reserve/settle; 10 s / 256 KB recording limit; emergency kill switch. Speaking exercises are placed **synchronously at lesson start** (`startLesson()`), stay visible when quota is exhausted, and always offer **Type instead** and **Skip speaking** (0 heart penalty). Basic browser **Web Speech API** fallback (`src/ai/speech/webSpeechFallback.ts`, explicit consent, zero Cloudflare AI cost) is honestly labelled as basic recognition. Guests and email-only accounts never reach advanced inference.

**Accounts / sync:** optional Firebase Google/Email accounts, D1 sync (`/api/sync/*`), opt-in weekly leaderboard, friends, notifications, feedback, self-service account deletion (`DELETE /api/account`), guest local-first mode (no PII).

**Owner admin `/#/admin`** (fail-closed unless `OWNER_ADMIN_UIDS`): Overview (incl. privacy-conscious *Learning & Private Beta Insights*), Users (server-enforced suspension), Curriculum (CSV/JSON export, draft/publish/rollback overlay), Audio (≤128 KB D1 override recordings), Hearts & Ads, AI Speaking analytics/controls, Feedback, Maintenance mode. Owner-only speaking diagnostics view for lesson ID / speaking count / build flags / auth eligibility.

**Routes** (`src/App.tsx`, HashRouter): `/` `/learn` `/review` `/vocabulary` `/reference` `/phrasebook` `/culture` `/placement` `/leaderboard` `/profile` `/settings` `/friends` `/lesson/:courseId/:lessonId` `/practice-hearts` `/onboarding` `/auth` `/privacy` `/terms` `/admin` `/lab` `/lab/speaking` `/audio-review` `/audition` `/phone` `/mobile` `/premium` (preview only).

**PWA/offline:** `vite-plugin-pwa` service worker (update banner), IndexedDB (`src/storage/db.ts`, versioned, non-destructive migrations, pre-migration backups), Cache Storage offline audio for phrasebook/lessons.

---

## 4. Repository map

| Area | Paths |
| :--- | :--- |
| Frontend | `src/App.tsx`, `src/pages/`, `src/components/`, `src/context/` (AppState, Auth, GamificationFeedback), `src/engine/`, `src/ai/`, `src/storage/`, `src/styles/` CSS tokens |
| Curriculum data | `src/curriculum/` (`courses/`, `chapters.ts`, `speakingExercises.ts`, `realLifeScenarios.ts`, `travelPhrasebook.ts`, `cultureCards.ts`, `audioManifest.ts`) |
| Main Worker | `worker/index.ts` (router, CORS, rate limit, suspension guard), `worker/admin.ts`, `worker/auth.ts`, `wrangler.toml` |
| Speaking Worker | `workers/speaking-api/src/{index,auth,quota,adaptiveQuota,audioValidation}.ts`, `workers/speaking-api/wrangler.toml` (+ isolated `workers/speaking-preview`) |
| DB migrations | `migrations/0001_initial_schema.sql`, `0003_owner_admin_platform.sql`, `0004_audio_overrides.sql` (the 0002/0005 gap is historical — those numbers were never used; `wrangler d1 migrations apply` handles it) |
| Validators/scripts | `scripts/curriculum/validate.mjs`, `scripts/audio/*` |
| Research (not shipped) | `ai/`, `ai-speech-experiments/`, `notebooks/` (Colab/ASR benchmarks), branch `feature/ai-speech-experiments` |
| Tests | `src/**/__tests__/` (engine, speech/AI, curriculum, components, pages), `worker/__tests__/` (auth, admin, owner-privilege, integration), `src/App.test.tsx`, `scripts/audio/pipeline.test.mjs` (all Vitest; 36 suites / 220 tests at handoff) |

---

## 5. Environment variables & secrets — NAMES ONLY

**Public build vars** (`.env.example`): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_API_BASE_URL` (blank in prod), `VITE_ENABLE_SPEAKING_LESSONS`, `VITE_SPEAKING_API_URL`, `VITE_FLAG_ACCOUNTS|GOOGLE_AUTH|EMAIL_AUTH|CLOUD_SYNC|LEADERBOARD|HEARTS|SIMULATED_ADS|LIVE_ADS|PREMIUM_UI`, `VITE_GAM_REWARDED_AD_UNIT`. (Firebase web keys are public by design; the browser key is referrer-restricted in Google Cloud Console — see `docs/AUTHENTICATION_SETUP.md`.)

**Cloudflare Worker secrets** (set in dashboard or `wrangler secret put`; never in Git):

| Worker | Secret | Purpose / status |
| :--- | :--- | :--- |
| `learnmalaylah` | `OWNER_ADMIN_UIDS` | Owner Firebase UID(s) → `/#/admin`. **Owner must confirm set** (not verifiable from Git) |
| `learnmalaylah` | `SPEAKING_INTERNAL_KEY` | Service-binding auth to speaking Worker (reported set) |
| `learnmalaylah` | `REWARDED_AD_SSV_ENABLED` | Must stay **unset/"false"** until cryptographic SSV exists |
| `learnmalaylah-speaking-lab-api` | `OWNER_ADMIN_UIDS` | Same UID → 30/day owner tier. **Owner must confirm set** |
| `learnmalaylah-speaking-lab-api` | `SPEAKING_INTERNAL_KEY` | Must equal the main Worker value |
| `learnmalaylah-speaking-lab-api` | `BETA_TESTER_EMAILS`, optional `BETA_TESTER_UIDS` | Optional while `privateBetaMode` is ON |

Non-secret Worker `[vars]` (quota defaults, `FIREBASE_PROJECT_ID`, `REQUIRE_GOOGLE_PROVIDER`, `EMERGENCY_DISABLE`, etc.) are in the two `wrangler.toml` files.
**Local CLI only:** `CLOUDFLARE_API_TOKEN` (scoped: Workers Scripts Edit, D1 Edit, Account Settings Read), `CLOUDFLARE_ACCOUNT_ID`, optional `GEMINI_API_KEY` (only to regenerate TTS MP3s).

---

## 6. Commands

Node.js **22.x** (verified on v22.23.5) + npm.

```bash
git clone https://github.com/learnmalaylah/LearnMalayLah.git && cd LearnMalayLah
npm ci
npm run dev                       # local dev (Vite)
# Mandatory gates before every commit:
npm run typecheck && npm run lint && npm run test && npm run curriculum:validate \
  && npm run build && npm run audio:validate -- --check-dist
```

**Deploy** (or just push verified commits to `main` → Workers Builds):
```bash
export CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05   # + CLOUDFLARE_API_TOKEN in env
VITE_ENABLE_SPEAKING_LESSONS=true \
VITE_SPEAKING_API_URL=https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev npm run build
npx wrangler deploy --env=""                                      # main Worker (+ dist/ assets)
npx wrangler deploy --config workers/speaking-api/wrangler.toml   # speaking Worker
```
**Rollback:** `npx wrangler deployments list --name <worker>` then `npx wrangler rollback <version-id> --name <worker>`; or `git revert`/redeploy a recovery tag (§9).
**D1 migrations:** `npx wrangler d1 migrations apply learnmalaylah-db --remote` (additive only; document any change in `docs/ARCHITECTURE.md`).
**Private D1 backup (never commit):** `npx wrangler d1 export learnmalaylah-db --remote --output="$HOME/Desktop/learnmalaylah-private-d1-backup-$(date +%F).sql"`.

---

## 7. Owner authorization & privilege model

- Owner = Firebase UID(s) in `OWNER_ADMIN_UIDS` **on both Workers**. Procedure: `docs/OWNER_MANUAL.md` + `docs/OWNER_TESTING_CHECKLIST.md` (Step 1 and Step 9).
- Privileges are decided only from the verified Firebase ID token + server-side secret; there is no client-settable role. Ordinary users cannot grant themselves owner/beta tiers (covered by Worker tests).
- Beta tiers: while `privateBetaMode` is ON every verified Google learner gets 10/day automatically; switching it OFF in `/#/admin → AI & Settings` reverts ordinary Google learners to the public allowance (default 3) instantly.

## 8. Free-tier & security safeguards (do not weaken)

- **AED 0:** no billing, no paid APIs, no SDKs with fees. Workers AI use capped by the 8,000-Neuron daily budget + adaptive throttling + kill switch (`EMERGENCY_DISABLE` / admin toggle).
- **Rewarded ads:** `liveRewardedAdsEnabled: false`; `/api/hearts/reward` with `source: "rewarded-ad"` is hard-blocked server-side unless `REWARDED_AD_SSV_ENABLED="true"` **and** real provider SSV exists. `claimId` replay protection alone is not proof of ad completion.
- **Payments:** none implemented; `/premium` is a non-functional preview.
- **Privacy:** local-first guest mode (no PII), no recordings stored, account deletion endpoint, no trackers, owner insights are aggregate-only.
- **Never commit:** secrets, `.env`, D1 `.sql` exports, Firebase UIDs, tester emails.

## 9. Branches & recovery tags

All branches live on GitHub; **never delete or force-push them**.
- `main` — production.
- `feature/ai-speech-experiments` — offline ONNX/WASM ASR research (**diverged on purpose; never merge**; no model weights ship in `dist/`).
- `feature/ai-speaking-integration`, `feature/animated-house-ads`, `feature/ui-beta-refinement`, `feature/personalized-real-life-practice`, `feature/practical-travel-companion` — merged sprint branches kept for history.
- Tags (never move/delete): `final-subscription-handoff-v2-2026-12-30` (**latest, final**), `final-subscription-handoff-2026-12-30`, `practical-travel-companion-2026-12-30` (= deployed app code `c27292c`), `personalized-real-life-2026-12-30`, `celebration-v3-2026-12-30`, `adaptive-ai-speaking-2026-12-30`, `speaking-private-beta-auto-2026-12-30`, `speaking-v2-2026-12-30`, `speaking-deterministic-2026-12-30`, `gamification-audio-sprint-2026-12-30`, `landing-redesign-2026-12-30`, `rewarded-ads-v2-2026-12-30`, `final-private-beta-ready-2026-12-30`, `release-v0.9.1-beta-ads-2026-12-29`, `post-ui-redesign-2026-12-29`, `stable-private-beta-2026-12-29`, `pre-final-beta-release-2026-12-29`, `pre-sprint-main-backup-2026-12-28`.

---

## 10. Known limitations & unverified areas (honest list)

1. **No physical-device testing has ever been performed by the AI** (iPhone Safari/PWA, Android Chrome/PWA). Automated tests run in Vitest/JSDOM; some QA used desktop/mobile-emulated Chromium. Firefox and WebKit untested. Highest risk: iOS silent-mode audio after mic release, mic capture on Safari, Google Sign-In inside a standalone iOS PWA, offline airplane-mode playback, Web Speech API variability.
2. **No native-speaker/linguistic or audio review** has occurred. Everything (312 lessons, 623 vocab, 48 speaking prompts, 12 scenarios, 104 phrases, 9 culture cards, placement items, 351 TTS clips) is `REVIEW_REQUIRED`. Audio is synthetic TTS.
3. **Whisper ms-MY recognition accuracy** has not been validated with real Malaysian speakers; the speaking result is a recognition check, not a pronunciation score.
4. **Owner analytics sampling:** *Learning & Private Beta Insights* aggregates by scanning only the **150 most recently updated `user_progress.state_json` rows** per request (bounded to stay in D1 free-tier read limits). Counts are indicative for ~10 testers, not exact; older learners fall outside the window; no UIDs/PII are returned. Other analytics (`analytics_daily_events`, speaking analytics) are separate and exact for what they record.
5. **Owner activation** (`OWNER_ADMIN_UIDS` on both Workers) and Google Cloud API-key restrictions cannot be verified from Git — owner must confirm.
6. **Placement/phrasebook/culture/notebook/destination guide** were verified by unit tests and live asset checks only; no browser visual QA was possible in the final sprint (browser subagent quota was exhausted).
7. **Live ads/payments**: not implemented beyond house test ads; SSV, custom domain, `ads.txt`, ad-network approval all outstanding. Privacy Policy/Terms pages are **drafts** needing legal review.
8. **Chapters 3–5**: roadmap only.
9. **CI**: Workers Builds deploys every push to `main` with no gating on tests; run the 6 gates locally first. GitHub Actions are not configured.
10. Dev-only `npm audit` advisories (4 moderate in `vite-plugin-pwa → workbox-build → glob/minimatch`, 0 production). `scripts/audio/pipeline.test.mjs` may rarely hit its 5 s timeout under heavy CPU load (re-run).
11. Single-owner bus factor: GitHub org `learnmalaylah`, Cloudflare account, Firebase project and the Google account behind them are owned by the founder; nothing depends on Antigravity.

---

## 11. Copy-ready onboarding prompts

### New Antigravity account
```
You are continuing development of LearnMalayLah (https://github.com/learnmalaylah/LearnMalayLah, branch main). You have no prior chat history. Clone the repo, run `npm ci`, then read IN ORDER: AGENTS.md, docs/START_HERE.md, docs/FINAL_SUBSCRIPTION_HANDOFF.md, NEXT_TASK.md, docs/DECISIONS.md, and the doc for the area you touch. Constraints: strictly AED 0 (no paid APIs/billing); never commit secrets, UIDs, tester emails, .env or .sql dumps; authentic Malaysian Malay (ms-MY, DBP) with NO Indonesian comparisons in learner-facing content; every new lesson/exercise/vocab/phrase carries reviewStatus 'REVIEW_REQUIRED'; keep curriculum in src/curriculum; no punitive hearts; never fake AI scoring; keep liveRewardedAdsEnabled false and the REWARDED_AD_SSV_ENABLED server guard, the 8,000-Neuron daily cap and the speaking kill switch intact. Do not deploy or touch production data unless I ask. Before committing run: npm run typecheck && npm run lint && npm run test && npm run curriculum:validate && npm run build && npm run audio:validate -- --check-dist, and report real results. Work on a feature branch; never move existing tags. My task: <DESCRIBE TASK>
```

### ChatGPT Codex (or any CLI agent)
```
Repo: learnmalaylah/LearnMalayLah (main). Node 22, `npm ci`. First read AGENTS.md, docs/START_HERE.md, docs/FINAL_SUBSCRIPTION_HANDOFF.md, NEXT_TASK.md. Architecture: React/Vite PWA (src/), Cloudflare Worker + D1 (worker/, migrations/), isolated speaking Worker with Durable Object quota guard (workers/speaking-api/), Firebase Auth, typed curriculum data (src/curriculum/). Obey every guardrail in AGENTS.md (AED 0, no secrets in Git, ms-MY only/no Indonesian comparisons, REVIEW_REQUIRED for new content, SSV ad guard, 8,000-Neuron cap). Make minimal, focused changes on a feature branch, run the six verification gates, report exact pass/fail output, and open a PR to main. Do not deploy, rotate credentials or modify production data. Task: <DESCRIBE TASK>
```
