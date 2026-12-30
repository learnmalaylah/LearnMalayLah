# LearnMalayLah — Next Task & Post-Subscription Checkpoint (`NEXT_TASK.md`)

**Last Updated**: 2026-12-30  
**Release State**: Final Subscription Handoff / Private Beta Ready (`v0.9.1-beta`)  
**Canonical Branch**: `main`  
**Recovery Rollback Tags (newest first)**:
- `practical-travel-companion-2026-12-30` (Optional Placement Assessment with zero automatic rewards, 104-phrase Offline Travel Phrasebook across 8 categories, 9 Malaysian Culture & Etiquette cards, Personal Vocabulary Notebook with favourites/collections/flashcards/export, Interactive Destination Guide modal, Privacy-Conscious Owner Beta Insights)
- `personalized-real-life-2026-12-30` (`14276c3`, Personalized Smart Review, 12 branching Real-Life Practice scenarios, diagnostic mistake explanations, Casual/Regular/Committed daily goals & quests, 51 vocab illustrations, Rimau companion states)
- `celebration-v3-2026-12-30` (`917c690`, Celebration Experience V3: 8 streak tiers, articulated Lesson/Perfect summary, Malaysian destination passport-stamping unit completion, Chapters 1–5 mastery seals, achievement unlocks, coherent priority queue, 16 celebration MP3s)
- `final-subscription-handoff-2026-12-30` (`20dee34`, Final post-subscription preservation & handoff checkpoint)
- `speaking-private-beta-auto-2026-12-30` (`cd68aac`, simplified `privateBetaMode` auto 10/day Google AI speaking + 30/day owner + 3/day public toggle)
- `speaking-v2-2026-12-30` (`c76430f`, Speaking Experience V2 UI, Web Speech API basic fallback, server-authoritative 3/10/30 tiered quotas)
- `speaking-deterministic-2026-12-30` (`8a41a36`, deterministic Google speaking placement, Unit 1 Lesson 4 speaking in both courses, server-gated Owner Speaking Diagnostics)
- `gamification-audio-sprint-2026-12-30` (`5ff43a0`, 0-heart blocking modal, +1 heart/3-combo, unlimited Private Beta Free Heart Gift +2, centralized coordinator)
- `landing-redesign-2026-12-30` (`4e57b61`, minimalist mobile-first landing page redesign)
- `rewarded-ads-v2-2026-12-30` (7-state ad completion-loop fix, articulated cartoon Rimau ads, 4 original music + SFX + Aoede voice-over MP3 soundtracks)
- `adaptive-ai-speaking-2026-12-30` (`397de1c`, adaptive free-tier Google AI speaking + `/#/admin` analytics live)
- `final-private-beta-ready-2026-12-30` (final private-beta QA polish, Chapters 3–5 roadmap, owner checklist, marketing & migration kits)
- `release-v0.9.1-beta-ads-2026-12-29` (`5218a4c`), `post-ui-redesign-2026-12-29` (`b9d4dd9`), `stable-private-beta-2026-12-29` (`4d42735`), `pre-final-beta-release-2026-12-29` (`3a9a1f7`), `pre-sprint-main-backup-2026-12-28` (`4b607dc`)  
**Canonical Production Website**: `https://learnmalaylah.learnmalaylah.workers.dev`  
**Owner Admin Dashboard**: `https://learnmalaylah.learnmalaylah.workers.dev/#/admin`  
**Isolated AI Speaking API Worker**: `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev`  
**Preserved Branches**: `main`, `feature/ai-speaking-integration`, `feature/ai-speech-experiments`, `feature/animated-house-ads`, `feature/ui-beta-refinement`, `feature/personalized-real-life-practice`, `feature/practical-travel-companion`  
**Total Additional Cost Incurred**: **AED 0**

---

## 1. Verified Production Inventory (2026-12-30)

- **Chapters & Units**: **2 Published Chapters** (`Chapter 1: Selamat Datang!` Units 1–10; `Chapter 2: Jom Belajar!` Units 11–20; Chapters 3–5 detailed in `docs/FUTURE_CURRICULUM_ROADMAP.md` for future Units 21–50), **20 Units per course**, signed-in Chapter 2 placement confirmation (zero XP/stamps/seals granted for skipped lessons), and collapsible roadmap units.
- **Curriculum & Real-Life Practice**: **312 playable lessons** (**157** English → Malay, **155** Malay → English), **1,614 exercises**, **623 vocabulary items** (all `REVIEW_REQUIRED`), **40 Grammar lessons**, **40 Read & Understand lessons**, **44 Listen & Learn lessons**, **48 AI Speaking exercises** across 24 lessons, **12 interactive branching Real-Life Practice conversation scenarios** (6 EN→MS + 6 MS→EN, `REVIEW_REQUIRED`), and **51 Malaysian vocabulary illustrations**.
- **Practical Learning & Travel Companion**:
  - **Optional Placement Assessment (`/placement`)**: Accessible from Onboarding and Profile; draws real vocabulary, grammar, reading/dialogue, and listening questions from the existing curriculum; recommends a starting unit with honest non-CEFR disclaimer; awards **0 XP, 0 completed lessons, 0 streaks, 0 passport stamps, and 0 chapter mastery seals**; preserves guest Unit 1 limits.
  - **Offline Travel Phrasebook (`/phrasebook`) & Malaysian Culture Cards (`/culture`)**: **104 authentic Malaysian Malay phrases** across 8 categories with normal/slow audio (reusing bundled MP3s), favourites, and one-tap offline Cache Storage audio download; **9 illustrated Malaysian Culture & Etiquette cards** (all `REVIEW_REQUIRED`, zero Indonesian comparisons); accessible without an account while keeping full course guest limits intact.
  - **Personal Vocabulary Notebook (`/vocabulary`)**: Saved/favourite words, learner-created collections, search & difficulty/register/collection filters, illustrated flashcards, direct "Practise Difficult Words" launch into Smart Review, and client-side CSV/JSON export.
  - **Interactive Destination Guide (`DestinationGuideModal.tsx`)**: Optional modal triggered from roadmap unit headers and Profile Travel Passport stamps reusing `RoadmapScenery`, `PassportStamp`, local food highlights, cultural tips, useful phrases, and unit vocabulary without cluttering the dashboard.
  - **Privacy-Conscious Owner Beta Insights (`/#/admin`)**: Aggregated 7d lesson starts/completions, daily quest participation, heart recoveries & ad-preview claims, commonly missed exercises, difficult vocab/grammar topics, and beta feedback trends (zero PII, zero stored audio/transcripts).
- **Audio**: **351 verified curriculum MP3 clips** (`201 ms-MY` Kore, `150 en-US` Aoede; `100.0%` coverage across 352 references, `0` corrupt, `0` silent, `0` clipped) **+ 4 original house ad soundtracks** (`public/audio/ads/ad-*.mp3`) **+ 16 original gamification celebration MP3s** (`public/audio/gamification/`, 452 KB total). All `100.0%` validated in `dist/audio/`.
- **Personalized Learning, Quests & Diagnostic Feedback**: Deterministic local Smart Review (`src/engine/smartReview.ts`) + Dashboard recommendation banner, Casual (5m) / Regular (10m) / Committed (15m) daily goals & 3 achievable daily quests (`src/engine/dailyQuests.ts`, zero mic/ad requirements, idempotent claims), beginner-friendly diagnostic mistake explanations (`evaluator.ts`), and contextual Rimau learning companion reactions (`rimauStates.ts`, `rimauCompanion.ts`).
- **Celebration Experience V3 & Hearts**: Blocking 0-heart recovery popup (`allowFinishInProgressLessonAtZero: false`), `+1` heart per 3 consecutive first-pass correct answers, unlimited Private Beta Free Heart Gift (`+2` hearts), `+3` rewarded house ad recovery (max `5` hearts), centralized priority-ordered `GamificationFeedbackProvider` + `GamificationCelebrationOverlay` (8 daily streak tiers with layered SVG flames, 3 distinct heart recovery animations, 2-stage Malaysian destination & passport-stamping unit completion, dynamic Chapters 1–5 mastery seal reveal with honest non-certification CEFR note, verified achievement unlocks, redesigned articulated-Rimau Lesson Summary with 3 variations + Perfect 100% animation, and safe preview Showcase V3 in `/#/lab`).
- **Full-Screen Animated Cartoon House Test Ads (v2)**: 4 original 5-second articulated-Rimau cartoon spots (`Heart Rescue`, `Discover Malaysia`, `Speak With Confidence`, `Streak Celebration`) driven by a one-way 7-state machine (zero restart loop, retry with same `transactionId`, background pause/resume, discreet mute, synchronized captions, zero commercial ad SDKs).
- **Speaking Experience V2 & Simplified Private Beta Quotas**:
  - Clean mobile-first speaking card (`LessonSpeakingExercise.tsx`), distinct red/green/info feedback states, zero heart penalty, **Type instead** & **Skip speaking** always available.
  - **Dual Speech Recognition**: Cloudflare Whisper (`@cf/openai/whisper-large-v3-turbo`) as advanced engine + browser Web Speech API (`webSpeechFallback.ts`, exact `ms-MY` / `en-US`, local preference, explicit consent, zero Cloudflare AI calls) offered when advanced quota is exhausted.
  - **Private Beta Auto-Tiered Quotas**: While `privateBetaMode` is ON (default `true`), every verified Google-authenticated learner automatically receives up to **10/day** (no individual allowlisting required); verified owner receives **30/day** (`OWNER_ADMIN_UIDS`); toggling `privateBetaMode` OFF in `/#/admin` immediately syncs to `QuotaGuardDO` (zero redeploy) and reverts ordinary Google learners to **3/day** (configurable). Guests & email-only users remain excluded. Hard **8,000-Neuron/day** global cap, rolling 7-day adaptive throttling, atomic reservations, 10s audio cap, and instant kill switch all enforced.
- **Automated Verification**: `typecheck` (0 errors), `lint` (0 errors), **36/36 Vitest suites (220/220 tests passed)**, `curriculum:validate` (0 errors), `audio:validate -- --check-dist` (100% pass across curriculum + 4 house ads + 16 gamification MP3s), production `vite build` (0 `.onnx`/`.wasm`/`.bin` weights in `dist/`), and verified fresh-checkout portability test.
- **Security Hardening**: Fail-closed `/api/admin/*` (`OWNER_ADMIN_UIDS`), RS256 Firebase JWT + Google provider verification, server-authoritative XP & anti-cheat, Durable Object AI quota caps, and server-enforced `REWARDED_AD_SSV_ENABLED` guard blocking forgeable client-asserted live rewarded ad claims until cryptographic SSV is implemented.

---

## 2. Immediate Owner-Only Actions (Start With `docs/OWNER_TESTING_CHECKLIST.md`)

1. **Activate Your Owner Account on BOTH Cloudflare Workers (2 Minutes)**:
   - Sign in with your Owner Google account at `https://learnmalaylah.learnmalaylah.workers.dev`, copy your Firebase UID from Firebase Console (`learnmalaylah-85c6b`), and set secret **`OWNER_ADMIN_UIDS`** to that UID on **both** `learnmalaylah` (unlocks `/#/admin` + Owner Speaking Diagnostics) and `learnmalaylah-speaking-lab-api` (unlocks **30/day** owner speaking tier).
2. **Physical iPhone & Android Testing (`docs/OWNER_TESTING_CHECKLIST.md`)**:
   - Verify Google Sign-In, cross-device cloud sync, Speaking Experience V2 (`10/day` for beta testers, `30/day` for owner, Web Speech fallback, iOS silent-mode audio after mic release), all 4 animated house test ads, gamification celebrations, and offline PWA mode on real phones.
3. **Verify Google Cloud Console Browser API Key Restrictions** (`docs/AUTHENTICATION_SETUP.md`).
4. **Native Malaysian Linguistic & Audio Review**:
   - Review `docs/CURRICULUM_REVIEW_QUEUE.md` (312 lessons, 623 vocab — all currently `REVIEW_REQUIRED`) and `/#/audio-review` (351 clips).
5. **Legal & Pre-Public-Launch Gate**:
   - Review draft `PrivacyPage.tsx`, `TermsPage.tsx`, and `docs/PRIVACY_AND_LEGAL_READINESS.md`, then work through `docs/PUBLIC_LAUNCH_CHECKLIST.md`. Keep real ads and payments OFF until custom domain + GAM approval + cryptographic SSV are completed.

---

## 3. Resuming Later With Free Antigravity or ChatGPT Codex

See **`docs/FINAL_SUBSCRIPTION_HANDOFF.md`** for dedicated copy-paste first-message prompts for both a **new Antigravity account** and **ChatGPT Codex**, or start any session with:
> *"Read `AGENTS.md`, `docs/FINAL_SUBSCRIPTION_HANDOFF.md`, `docs/START_HERE.md`, and `NEXT_TASK.md` on `main`. Then help me with `<your next goal>` while preserving AED 0 spend and running all six verification checks."*

