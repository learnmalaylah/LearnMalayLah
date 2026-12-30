# LearnMalayLah — Project Status Checkpoint

**Last Updated**: 2026-12-30 (final subscription handoff)  
**Current Phase**: Practical Learning & Travel Companion Sprint (`v0.9.1-beta`) — 312 lessons, 1,614 exercises, 623 vocab, 48 AI speaking exercises, 12 Real-Life Practice scenarios, 104 Offline Travel Phrasebook phrases, 9 Malaysian Culture cards, Optional Placement Check, Personal Vocabulary Notebook, Interactive Destination Guide, Owner Beta Insights, 351 curriculum + 4 house ad + 16 gamification MP3s, 36/36 Vitest suites (220 tests)  
**Incremental Spend**: AED 0  

---

## 0. Final Handoff Status (2026-12-30) — supersedes older verification/next-step tables below

- **Deployed application code:** `c27292c` (tag `practical-travel-companion-2026-12-30`); later commits are docs-only. Final recovery tag: `final-subscription-handoff-v2-2026-12-30`.
- **Fresh-clone verification (Node v22.23.5):** `npm ci`, `typecheck`, `lint`, `test` (**36/36 suites, 220/220 tests**), `curriculum:validate` (312 lessons / 1,614 exercises / 623 vocab, 0 errors), `build`, `audio:validate -- --check-dist` — see `docs/FINAL_SUBSCRIPTION_HANDOFF.md` §4 for the recorded results.
- **Not verified / open:** physical-device testing, native linguistic and audio review, legal review, owner activation of `OWNER_ADMIN_UIDS`, Whisper `ms-MY` accuracy, visual browser QA of the Travel Companion sprint. Owner analytics sample the 150 most recent progress snapshots.
- **Entry points:** `docs/START_HERE.md` (definitive), `docs/FINAL_SUBSCRIPTION_HANDOFF.md`, `NEXT_TASK.md`.

---

## 1. Completed Work

### Milestones 1–3: Foundation, Core Learning Loop & Branding
- Zero-budget React 19 + TypeScript + Vite 8 + Vanilla CSS + IndexedDB + PWA (`vite-plugin-pwa`) architecture.
- Dual course directions (**English → Malaysian Malay** & **Malay → English**), non-punitive mastery (zero hearts), local-first IndexedDB persistence with JSON export/import, SM-2 spaced-repetition review (`/review`), personal My Vocabulary (`/vocabulary`), and Settings (`/settings`).

### Founder Feedback, Mobile-First, Gamification & Simplified UX Sprints (2026-12-16 – 2026-12-18)
- **Preserved Navigation & Identity**: Retained primary navigation (`Learn`, `Review`, `Vocabulary`, `Settings`), **LearnMalayLah** brand, existing **Rimau** mascot artwork, Malaysian green/gold palette, light/dark themes, and full IndexedDB progress compatibility.
- **Gamification, Rimau 15-State Animation & Single-Viewport Mobile Lesson Experience**: 15-state GPU-accelerated Rimau animations, duplicate-safe combos, 13 original procedural Web Audio SFX yielding to speech, Vibration API haptics, `100dvh` flex Lesson Shell (non-overlapping `Learn More` + `Begin Lesson` dock), temporary overlays, Lesson Celebration Summary, and lazy dev-only `/#/lab`.
- **Malaysian Adventure Roadmap & Travel Passport**: Dynamic continuous winding SVG trail supporting units of any lesson count, distinct rounded-square **Grammar (`G`)** book nodes, distinct **blue headphones (`L`)** listening nodes, independent per-unit sequential unlocking with route-level lock guards, vibrant Travel Passport stamps (`v1→v2` migration), and GPU artwork manifests (`docs/ILLUSTRATION_MANIFEST.json`, `docs/ROADMAP_ILLUSTRATION_MANIFEST.json`).
- **Focused Microlearning, 6 Dedicated Grammar Lessons & Zero Answer Leaks**: Unit 1 split into 2–3 word micro-lessons, 6 dedicated Grammar lessons (`3 EN→MS`: *Mahu vs. Nak*, *Kita vs. Kami*, *Malay Word Order*; `3 MS→EN`: *Kata Ganti Nama & "We"*, *Susunan Kata Bahasa Inggeris*, *Permintaan Sopan*), spaced mistake reintroduction (3 questions ahead, max 1 retry, no duplicate XP/combo), zero answer-leaking placeholders/badges/hints, and PWA **Download App** install modal (`InstallAppModal.tsx`).

### Guided Listen & Learn, Acoustic Alignment & Pre-Beta Audit Sprint (2026-12-28)
- **Dedicated Listen & Learn Engine (`GuidedListeningCard.tsx`, `speech.ts`, `LessonPage.tsx`, `LessonPage.css`)**:
  - Reusable mobile-first blue-accent listening interface supporting Light & Dark themes, equal-sized `48px` **Listen** (`Play`/`Pause`/`Resume`) and **Slow** (`0.72×`) buttons, `44px` unlimited **Replay**, real playback progress bar (`HTMLAudioElement` + Web Audio fallback), tappable underlined words backed by exact single-word MP3s (zero overlap), and post-submission translation + vocabulary breakdown.
  - Supports all **6 guided listening modes**: `read-along`, `meaning`, `missing-word` (masks hidden word as `_____` until submission), `passage`, `independent` (transcript hidden by default with penalty-free toggle), and `dialogue` (speaker turn tags).
- **10 Dedicated Listen & Learn Lessons (`en-ms-listening.ts`, `ms-en-listening.ts`, `DashboardPage.tsx`)**:
  - Expanded curriculum to **48 playable lessons (`25 EN→MS` + `23 MS→EN`)**, **`294` validated exercises** (including **50 guided listening exercises** across all 6 modes), and **`135` vocabulary items** (`reviewStatus: 'REVIEW_REQUIRED'`, zero Indonesian comparisons).
  - Placed 5 listening lessons per course (End of Unit 1, Middle & End of Unit 2, Middle & End of Unit 3 — never at the start of Unit 1) rendered as blue headphones (`L`) nodes on the Malaysian Adventure Roadmap with non-destructive progress & passport-stamp preservation.
- **Exact Audio Generation, Acoustic Phrase Alignment & Unit 2–3 Vocab Fixes (`scripts/audio/align-phrases.mjs`, `audioAlignments.ts`, `AudioReviewPage.tsx`, `offlineAssets.ts`)**:
  - Synthesized **46 exact Kore (`ms-MY`) and Aoede (`en-US`) MP3 clips** at AED 0 (**36** new Listen & Learn recordings + **10** exact Unit 2–3 single-word/short-phrase vocabulary recordings: `Ringgit`, `Tiket`, `Keluarga`, `Kawan`, `Belum`, `Tak apa`, `Sekejap`, `Book`, `Fried chicken`, `Fresh fruit`) → **`192` valid non-silent MP3s (`2,589.6 KB` total; `100%` coverage across all 193 references, 135 vocab, 264 spoken exercises, and 86 listening exercises)**.
  - Measured genuine acoustic pause boundaries with `ffmpeg silencedetect` (never fabricating evenly spaced word timings): **25 / 50** guided listening clips use verified phrase/turn-level synchronized highlighting (`mode: 'verified-phrase'`, zero layout shift via background-color only), and **25 / 50** honestly render as `static-transcript`.
  - Bumped Workbox Range-enabled offline audio cache to `learnmalaylah-audio-v4` (`2026-12-28-v3`) and extended lazy dev-only `/#/audio-review` with `Phrase Sync` / `Static Transcript` alignment badges.
- **Private Beta Preparation (`BetaFeedbackModal.tsx`, `PrivacyPage.tsx`, `TermsPage.tsx`, `appMeta.ts`, `docs/BETA_READINESS_AUDIT.md`, `docs/PRIVATE_BETA_TESTER_GUIDE.md`)**:
  - Added zero-PII **Report a Problem / Send Feedback** modal (6 categories, auto-populated lesson/exercise/version context, 1-tap clipboard copy + free GitHub Issue link) accessible from Settings → About and every Lesson topbar (`Flag` icon).
  - Added plain-language **Draft Privacy Policy** (`/#/privacy`) and **Draft Terms of Use** (`/#/terms`) clearly marked *Draft — Pending Owner Review*, updated to accurately reflect optional accounts, cloud sync, opt-in leaderboards, and disabled live ads.
  - Added discreet `v0.9.0-beta.1 · Private Beta` indicator in Settings → About & Landing footer, dynamic Settings offline counts (`48 lessons / 192 clips`), and [PRIVATE_BETA_TESTER_GUIDE.md](docs/PRIVATE_BETA_TESTER_GUIDE.md) with iPhone/Android install steps and a 10-question tester questionnaire.

### Pre-Launch Account, Social, Hearts & Migration Infrastructure Sprint (2026-12-28)
- **Cloudflare Workers + D1 Backend (`wrangler.toml`, `migrations/0001_initial_schema.sql`, `worker/`)**:
  - Versioned D1 SQLite schema (`users`, `user_progress`, `learning_events`, `heart_transactions`, `weekly_leaderboard`, `rate_limits`) with zero plaintext email storage and future `entitlement_tier` / `league_id` extensibility.
  - Web Crypto (`crypto.subtle`) Firebase RS256 ID token verifier (`worker/auth.ts`), per-UID rate limiting (`worker/rateLimit.ts`), server-authoritative XP validation & duplicate event prevention (`worker/validation.ts`), and authenticated `/api/*` endpoints (`worker/index.ts`).
- **Optional Accounts, Cloud Sync, Profile & Weekly Leaderboard (`src/engine/auth.ts`, `src/engine/cloudSync.ts`, `src/context/AuthContext.tsx`, `AuthPage.tsx`, `ProfilePage.tsx`, `LeaderboardPage.tsx`)**:
  - Lazy-loaded official `firebase/auth` client (Google popup→redirect fallback + Email/Password register/verify/login/reset) alongside Guest Mode and a clearly labeled Local Beta Preview Mode when Firebase env vars are not yet configured.
  - Non-destructive IndexedDB `schemaVersion: 3` migration with per-UID storage scope isolation, automatic pre-migration backups, deterministic XP merge, and offline event queue flushing.
  - Polished `/profile` page accessible from the Dashboard header (preserving the 4-tab bottom nav `Learn`, `Review`, `Vocabulary`, `Settings`) and opt-in `/leaderboard` page on a Monday 00:00 MYT (`UTC+8`) weekly reset with zero fake production users.
- **Configurable Heart System, Offline Recovery Practice & Rewarded Ad Readiness (`heartsConfig.ts`, `hearts.ts`, `heartPractice.ts`, `rewardedAds.ts`, `HeartsIndicator.tsx`, `HeartsModal.tsx`, `RewardedAdModal.tsx`, `HeartPracticePage.tsx`, `featureFlags.ts`)**:
  - 5/5 hearts, `-1` idempotent penalty on genuine first-pass wrong graded answers (in-progress lessons always completable at 0 hearts), `+1/60m` auto-refill with backward clock guard, offline-capable `/practice-hearts` (`+2` hearts, 0 risked), clearly-badged simulated test ad preview (`+3` hearts, blocked offline, `5/day` cap), and owner feature flags with `liveRewardedAdsEnabled: false` & `futurePremiumEntitlementsEnabled: false` strictly enforced in Private Beta.
- **Account Migration Handoff Documentation**: Created `docs/ACCOUNT_MIGRATION.md`, `docs/AUTHENTICATION_SETUP.md`, `docs/DATABASE_ARCHITECTURE.md`, `docs/HEARTS_AND_ADS.md`, and placeholder-only `.env.example`.

---

## 2. Verification Summary (2026-12-28 — historical; superseded by §0)

| Check | Result |
| :--- | :--- |
| `npm run curriculum:validate` | Pass — **48 playable lessons** (`25 EN→MS`, `23 MS→EN`), **`294` exercises** (`11` types incl. `50` `guided-listening`), **`135` vocabulary items**, `39` illustrations (`37` used), `0` errors |
| `npm run audio:validate -- --check-dist` | Pass — **`193/193` (`100.0%`)** unique refs, **`135/135` (`100%`)** vocab, **`264/264` (`100%`)** spoken exercises, **`86/86` (`100%`)** listening, **`192` valid MP3s** (`0` corrupt, `0` silent, `2,589.6 KB` total, all present in `dist/audio/`) |
| `npm run lint` & `npm run typecheck` | Pass (0 ESLint errors, 0 TypeScript errors) |
| `npm run test` | Pass (**12 test files, 63/63 Vitest tests passed** — including Hearts/Refill/Ads/FeatureFlags/MYT weekly window and Cloudflare Worker API security/auth/rate-limit/deletion suites) |
| `npm run build` | Pass (`1.83s`, clean Vite production build + PWA precache + Range-enabled `learnmalaylah-audio-v4`) |
| Live Production (`learnmalaylah.learnmalaylah.workers.dev`) + Remote D1 (`APAC v3-prod`) + Firebase (`learnmalaylah-85c6b`) E2E | **Pass** — `0001_initial_schema.sql` applied to remote D1 (`12` commands in `1.94ms`, all 6 tables verified); `/api/health` (`200`, `d1Bound: true`, `firebaseConfigured: true`), unauth `401`, `/__/auth/handler` Safari proxy (`200`), MP3 audio (`200`), real Firebase sign-up + RS256 JWKS verification, email-as-username `400` guard, guest migration & cross-device recovery, authoritative XP + tampered/duplicate rejection, 2-account weekly leaderboard (`#1 AliceProdMY 45 XP`, `#2 BobProdMY 30 XP`), idempotent hearts reward, and full cascading deletion (`0` leftover rows in remote D1) all verified |
| Google Cloud API Key Restrictions & Physical iPhone/Android Verification | **Requires owner verification** — confirm Google Cloud Console browser key restrictions and test Google OAuth / installed PWA / audio on physical iPhone Safari & Android Chrome at `https://learnmalaylah.learnmalaylah.workers.dev` |

---

## 3. Next Steps (historical — superseded by `NEXT_TASK.md`; the account-migration items are complete)

1. **Workspace Migration to New Google Account**: Follow the 10-minute checklist in `docs/ACCOUNT_MIGRATION.md`.
2. **One-Time Live Backend Provisioning (AED 0 Free Tier)**: Create Firebase Spark project (`docs/AUTHENTICATION_SETUP.md`) and Cloudflare D1 database (`docs/DATABASE_ARCHITECTURE.md`) when ready to turn on live cross-device accounts & leaderboards.
3. **Physical Phone Verification (iPhone & Android)**: Test Add to Home Screen, audio playback, offline mode, hearts, and (once provisioned) live Google/Email sign-in on real phones.
4. **Human Linguistic & Legal Review**: Review `docs/CURRICULUM_REVIEW_QUEUE.md`, `/#/audio-review`, and draft Privacy/Terms pages before public launch.

## Private beta UI refinement · feature branch

The release baseline is v0.9.1-beta. Proposed changes include mobile onboarding, the public course preview, five navigation destinations, compact chapters, collapsible units and Profile collections. Authenticated learners can confirm Chapter 2 placement separately for each course. Guests retain Unit 1. Review uses synthetic accounts and local storage. Owner review is pending.

## Landing page redesign (2026-12-30)
- Minimalist mobile-first landing page (nav, hero, what you can learn, how it works, about, final CTA, footer). Returning/signed-in users see "Continue Learning" -> /learn.
- Automated: typecheck, lint, 30 files / 176 tests, curriculum:validate, build, audio:validate all pass.
- NOT verified in a real browser (browser QA agents hit model quota); owner should check on physical iPhone/Android.

## Enhanced Gamification, Animation & Audio Sprint (2026-12-30)
- **Phase 1 Fixes**:
  - Fixed Unit 1 Lesson 4 (`en-ms-u1-l4`) speaking exercise race condition in `LessonPage.tsx` (late-authorizing `useSpeakingBetaAccess` now idempotently appends speaking exercises to the active lesson queue) and widened Google provider detection in `src/engine/auth.ts` across all `providerData` entries. Preserved adaptive 0–2 daily quota and 8,000-Neuron cap.
  - Blocked in-progress lesson progression when hearts reach 0 and automatically open `HeartsModal` (`allowFinishInProgressLessonAtZero: false`).
  - Added +1 heart recovery every 3 consecutive first-pass correct answers (`combo` source), unlimited Private Beta Free Heart Gift (+2 hearts, no cooldown/cap, `free-beta` source), preserved +3 rewarded ad recovery and max-heart cap (5), and preserved the ad completion restart-loop fix.
- **Phases 2–6 (Gamification, Audio & Coordinator)**:
  - Generated 10 original pre-bundled celebration MP3s under `public/audio/gamification/` (264 KB total) using Kore (`ms-MY`) / Aoede (`en-US`) voice-overs + original music/SFX, validated by `npm run audio:validate -- --check-dist`.
  - Built centralized `gamificationAudio.ts`, `gamificationCoordinator.ts` (strict deduplication by `eventId`, `transactionId`, and daily streak `YYYY-MM-DD`), `GamificationFeedbackContext.tsx`, and `GamificationCelebrationOverlay.tsx` (articulated Rimau daily streak & 3/7/14/30/50/100/365 milestones, Ad Reward Heart Catch, Free Heart Gift box, non-blocking 3-in-a-row combo heart banner, Unit & Chapter completion).
  - Added **Section 8: Gamification Showcase (Safe Preview Mode)** in `/#/lab` (`FeedbackLabPage.tsx`).
- **Verification**:
  - All 6 automated gates passed: `typecheck` (0 errors), `lint` (0 errors), `test` (**31 files / 186 tests passed**), `curriculum:validate` (312 lessons / 1,614 exercises / 623 vocab), `build`, `audio:validate -- --check-dist` (100%, including 4/4 house ads + 10/10 gamification MP3s).
  - Note: Automated Vitest + JSDOM verification passed; physical iPhone/Android audio/animation testing remains an owner-only step.

## Deterministic AI Speaking Fix & Owner Diagnostics (2026-12-30)
- **Root causes fixed**:
  1. Displayed Unit 1 Lesson 4 in EN->MS is `en-ms-u1-l2b` ("Saying Where You Live"), while `en-ms-u1-l4` ("Yes, No & Simple Questions") is Displayed Lesson 9. Added 2 curated speaking exercises to `en-ms-u1-l2b` (EN->MS) and 2 to `ms-en-u1-l3` (MS->EN Displayed Unit 1 Lesson 4: "Perkataan Harian Penting") reusing verified static MP3s (48 total speaking exercises).
  2. Made Google-authenticated speaking eligibility synchronous and deterministic in `useSpeakingBetaAccess.ts` so `LessonPage.tsx` places speaking exercises at `startLesson()` without waiting for `/quota`, and keeps exercises visible when quota is exhausted with Type instead / Skip speaking.
  3. Added server-gated `OwnerSpeakingDiagnostics.tsx` panel on `LessonPage` (hidden for non-owners, zero raw tokens/PII).
- **Verification**: 6-step suite passed (32 files / 190 tests, 0 errors).

## Speaking Experience V2 & Tiered Quotas (2026-12-30)
- **Server-Authoritative Tiered AI Speaking Allowances**:
  - Public Google learners: **3** attempts/day (0–3 configurable in Owner Dashboard).
  - Authorized Private-Beta testers: **10** attempts/day (0–10 configurable; server-verified via `BETA_TESTER_UIDS` / `BETA_TESTER_EMAILS`).
  - Verified Owner: **30** attempts/day (0–30 configurable; server-verified via `OWNER_ADMIN_UIDS`).
  - Adaptive forecasting, automatic scale-down under high demand, hard 8,000-Neuron cap, 10s audio limit, atomic reservation, and emergency kill switch all preserved.
- **Speaking Experience V2**:
  - Redesigned `LessonSpeakingExercise.tsx` + `SpeakingExerciseCard.css` with simplified layout (1 instruction, large phrase, Listen/Slow, central mic, discreet counter, 1 feedback card, minimal Type Instead & Skip).
  - Distinct red ("Not quite! Try again." + word diffs + gentle SFX + 0 heart penalty), green (recognized), and neutral info (mic/silence/network errors) feedback states.
  - Added Web Speech API basic fallback (`webSpeechFallback.ts`, exact `ms-MY` / `en-US`, local-processing preference when supported, explicit browser consent, zero Cloudflare AI calls) offered once advanced quota is exhausted, plus Advanced vs. Basic comparison in Speaking Lab.
- **Verification**: 6-step suite passed (**33 files / 195 tests**, 0 errors). Both Cloudflare Workers (`learnmalaylah-speaking-lab-api` and `learnmalaylah`) deployed.

## Simplified Private Beta AI Speaking Access (2026-12-30)
- While `privateBetaMode` is enabled (default `true`), every verified Google-authenticated learner automatically receives up to **10** advanced AI speaking attempts/day without individual allowlisting.
- Verified owner retains up to **30** attempts/day (`OWNER_ADMIN_UIDS`).
- Toggling `privateBetaMode` OFF in `/#/admin` immediately syncs to `QuotaGuardDO` (zero redeploy) and reverts ordinary Google learners to the configurable public allowance (**3/day**).
- Preserved: server-side Google auth, cross-device shared UID quotas, adaptive throttling, 8,000-Neuron cap, atomic reservations, kill switch, basic Web Speech fallback, and penalty-free typing/skipping. Guests & email-only users remain excluded.
- Verification: 6-step suite passed (**33 files / 195 tests**, 0 errors).

## Celebration Experience V3 (2026-12-30)
- **Audio**: Expanded pre-generated celebration MP3s from 10 to **16 tracks** (`public/audio/gamification/`, 452 KB total) adding `lesson-complete`, `lesson-perfect`, `streak-legend`, `speaking-milestone`, `achievement-unlock`, and `passport-stamp` with original music, tactile stamp thump SFX, and Aoede/Kore voice-overs (AED 0, 100% validated in `dist/`).
- **Daily Streak V3**: 8 distinct visual/flame/pose tiers (`welcome` Day 1 + 3, 7, 14, 30, 50, 100, 365-day milestones) with layered animated SVG flames and persistent `localStorage` milestone deduplication (`lml_celebrated_milestones_v1`) so completed milestones never replay on refresh/reopen.
- **Lesson, Unit, Chapter & Achievement V3**:
  - Redesigned `LessonCelebrationSummary.tsx` with articulated Rimau (`ArticulatedRimau`), 3 distinct lesson celebration variations, special golden Perfect Lesson (100%) animation, Hearts Restored & Daily Streak metric tiles, and non-overlapping V3 audio.
  - Upgraded `unit-complete` into a 2-stage Malaysian destination arrival (`RoadmapScenery`) + tactile `PassportStamp` slamming reveal.
  - Upgraded `chapter-complete` into a grand cinematic mastery seal reveal dynamically driven by `CHAPTER_DEFINITIONS` (ready for future Chapters 3–5) with honest non-certification CEFR disclaimer.
  - Added `achievement-unlock` celebrations for real unlocked achievements, first speaking, first perfect, XP milestones, passport collections, and combo milestones, ordered coherently via `enqueueCelebrationOrdered`.
  - Extended `/#/lab` Section 8 Gamification Showcase V3 + rendered synchronized `celebration-v3-showcase-with-audio.mp4`.
- **Verification**: 6-step suite passed (**34 files / 205 tests**, 0 errors, `16/16` gamification MP3s validated).

## Personalized Learning & Real-Life Practice Sprint (2026-12-30)
- **Phase 1 (Smart Review & Dashboard Recommendations)**: Built deterministic local `src/engine/smartReview.ts` (`buildSmartReviewPlan`, `getDashboardRecommendation`) prioritizing recent mistakes, weak vocabulary (low SM-2 ease / `again` / `hard`), confusable word pairs, grammar/listening mistakes, due SRS cards, and reinforcement topics while preserving guest Unit 1 boundaries. Integrated Smart Review tab into `ReviewPage.tsx` and Recommended Activity banner into `DashboardPage.tsx`.
- **Phase 2 (Interactive Real-Life Conversations)**: Authored **12 branching scenarios** (**6 EN→MS** + **6 MS→EN**, all `REVIEW_REQUIRED`, authentic Malaysian Malay, zero Indonesian comparisons, reusing verified static MP3s at AED 0) in `src/curriculum/realLifeScenarios.ts` + interactive `RealLifePracticeSession.tsx` (choice, typing, listening, and optional speaking respecting existing quotas & Web Speech fallback).
- **Phase 3 (Diagnostic Mistake Explanations)**: Upgraded `src/engine/evaluator.ts` (`diagnoseTextMistake`) with beginner-friendly explanations & usage examples for meaning-changing spelling pairs, word order, missing words, formal vs. informal Malay register (`mahu`/`nak`, `tidak`/`tak`), wrong vocabulary, grammar, and listening misunderstandings, preserving all protected pairs and typo tolerance.
- **Phase 4 (Daily Learning Goals & Quests)**: Added `src/engine/dailyQuests.ts` + `DailyQuestsCard.tsx` with Casual (5m) / Regular (10m) / Committed (15m) goal selector, 3 achievable daily quests (zero microphone/ad requirements), idempotent quest XP claims, and V3 celebration integration.
- **Phase 5 & 6 (Illustrated Vocabulary & Rimau Companion)**: Added **12 new Malaysian vocabulary illustrations** (`51` total in `ILLUSTRATION_CATALOG`) + `inferIllustrationIdForVocab`, and extended `rimauStates.ts` + `rimauCompanion.ts` with `curious`, `encouraging`, `listening`, `speaking`, `explaining`, and `comforting` companion reactions.
- **Verification**: 6-step suite passed (**35 files / 213 tests**, `0` errors, `51` catalog illustrations, `16/16` gamification MP3s validated).


