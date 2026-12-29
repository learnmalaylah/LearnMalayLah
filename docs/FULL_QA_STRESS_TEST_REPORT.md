# LearnMalayLah — Full Independent QA, Security, Resilience & Stress Test Report

**Audit Date**: 2026-12-29  
**Canonical Branch**: `main`  
**Live Production Website**: https://learnmalaylah.learnmalaylah.workers.dev  
**Production Worker Version**: `f03148a7-624e-4e79-889c-b88ab7ee5e09`  
**Speaking API Worker**: https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev (beta-gated: `REQUIRE_BETA_ALLOWLIST="true"`)  
**Total Cost Incurred**: **AED 0**

---

## 1. Environments & Browser Versions Actually Tested

| Environment | Exact Version | Scope |
| :--- | :--- | :--- |
| **Node.js / Vitest** | Node 22 / Vitest 4.1.4 (jsdom + Worker handler) | 23 test files / 130 automated tests + programmatic 312-lesson walkthrough |
| **Headless Chromium** | `159.0.8154.6` (Playwright, Ubuntu 24.04) | 6 viewports (`320, 375, 390, 430, 768, 1280px`), Light & Dark themes, 5 pages, offline Read & Understand walkthrough |
| **Headless Firefox** | `159.0` (Playwright, Ubuntu 24.04) | Initial boot, render, title, zero runtime/page errors |
| **Headless WebKit** | `27.2` (Playwright, Linux WebKit — **NOT physical iPhone Safari**) | Initial boot, render, title, zero runtime/page errors |
| **Cloudflare Edge Production** | `learnmalaylah.learnmalaylah.workers.dev` | Live `GET /api/health`, `GET /api/config/public`, unauth `401` on `/api/admin/overview` & `/api/leaderboard?scope=friends`, MP3 delivery |

> **Honest Hardware Boundary**: No physical iPhone, iPad, or Android smartphone was available in this cloud VM. Simulated Linux WebKit `27.2` and mobile Chromium viewports do **not** replace physical iOS Safari / installed PWA testing (particularly hardware silent-switch audio routing, post-microphone speaker restoration, and real Google OAuth popups/redirects on iOS).

---

## 2. Reading Curriculum Additions (Part 1)

- Added first-class `lessonKind: 'reading'` (**Read & Understand** / **Baca & Faham**) and structured `ReadingPassage` metadata (`title`, `genre`, `text`, `translation`, `highlightedWords`, optional `audioId`).
- **40 Dedicated Reading Lessons** (1 per unit across all 20 units in both courses):
  - **Chapter 1 (`src/curriculum/courses/chapter1-reading.ts`)**: 20 new Malaysian-themed lessons (10 EN→MS, 10 MS→EN) covering signs, mamak menus, LRT notices, fridge notes, pasar malam price boards, text messages, hotel cards, office notes, Hari Raya open house invitations, and milestone letters — featuring Main Idea, True/False, Specific Detail, Sentence Ordering, and Short Written Response exercises.
  - **Chapter 2 (`en-ms-chapter2.ts` & `ms-en-chapter2.ts`)**: Upgraded all 20 existing reading lessons (`l5` in Units 11–20) to `lessonKind: 'reading'` with structured `ReadingPassage` cards while preserving 100% of existing lesson IDs.
- **Beginner-Friendly Reading UI (`LessonPage.tsx`)**: Translation is collapsed by default (`<details>`), unfamiliar vocabulary is highlighted cleanly, and audio playback is strictly optional so reading comprehension works independently of listening.
- **Review & Admin Integration**: Added Reading replay to `ReviewPage.tsx` (`Quick Grammar, Reading & Listening Replay`) and added `'reading'` to `curriculumImport.ts`.

---

## 3. Full Curriculum Functional Audit (Part 2)

Executed programmatically in `src/engine/__tests__/fullQaAudit.test.ts` + `npm run curriculum:validate`:

- **Lessons Tested**: **312 / 312 playable lessons** (`157` EN→MS, `155` MS→EN) across 2 published chapters (20 units). Chapters 3–5 remain Coming Soon with 0 incomplete lessons.
- **Exercises Tested**: **1,614 / 1,614 exercises** across all 11 exercise types + **44 AI speaking exercises** (22 lessons across Units 1–20).
- **Vocabulary Tested**: **623 / 623 vocabulary items** (all tagged `REVIEW_REQUIRED` pending native educator review).
- **Verified Invariants**:
  - 100% of exercises accept their `standardAnswer` and all `acceptedVariants`.
  - 100% of exercises reject clearly wrong options, reversed word orders, mismatched word-match pairs, and garbage text.
  - Benign 1-character spelling typos on ≥6-character words are accepted with discreet correction feedback, while minimal pairs (`kita`/`kami`, `air`/`ais`, `nak`/`tak`) are strictly protected.
  - 0 answer-leaking placeholders; 0 duplicate lesson/exercise/vocabulary IDs; 0 forbidden Indonesian-comparison strings.
  - Passport stamp bonus (+50 XP) is awarded once per unit and verified non-duplicable on replay.

---

## 4. Audio Coverage & Integrity

- `npm run audio:validate -- --check-dist`: **PASSED (100.0% coverage, 0 errors)**
  - **Unique clips**: `352/352` (`100.0%`)
  - **Vocabulary audio**: `623/623` (`100.0%`)
  - **Exercise audio**: `1,550/1,550` (`100.0%`)
  - **Listening audio**: `242/242` (`100.0%`)
  - **Verified MP3s**: `351 valid | 0 corrupt | 0 silent | 5,557.7 KB total` (201 `ms-MY` Kore, 150 `en-US` Aoede).

---

## 5. User Journeys, Offline Resilience, Speaking & Gameplay (Parts 3–6)

- **User Journeys**: Verified 3-step onboarding (`Welcome -> Choose Language -> Choose how to continue`), light-mode default (`data-theme="light"`), guest Unit 1 gating (`requiresAccount: true` on Units 2–20), Chapter 2 locking until Chapter 1 finishes (`requiresPreviousChapter: 1`), independent EN→MS and MS→EN progression, and Chapter 3–5 Coming Soon state.
- **Offline & Network Resilience**:
  - Verified mid-lesson network cut (`page.context.set_offline(true)`) during a Read & Understand lesson: answering, checking, and advancing worked cleanly with 0 page errors.
  - Verified HTTP `206 Partial Content` rejection and clean resume on offline course download (`simplifiedUxAndOffline.test.tsx`).
  - Verified chapter-scoped offline catalogs (`getChapterOfflineCatalog(1)` vs `getChapterOfflineCatalog(2)`) so mobile users can download Chapter 1 or Chapter 2 independently.
- **AI Speaking Resilience**: Covered by `onlineSpeaking.test.tsx`, `lessonSpeakingIntegration.test.tsx`, `workerApi.test.ts`, and `compare.test.ts` (typed fallback, speaking skip with 0 XP and 0 heart loss, duplicate XP prevention, 10 attempts/user/day and 8,000 Neurons/day server ceilings, max 10s duration, zero raw audio/transcript persistence). Real Cloudflare Workers AI quota was **not** stress-exhausted during QA.
- **Gameplay**: Verified heart depletion to 0 (never negative), 60-min auto-refill cap at 5, free practice +2 hearts with `transactionId` replay dedupe, rewarded ad +3 hearts with 5/day limit and cooldown, and live ads remaining OFF (`liveRewardedAdsEnabled: false`).

---

## 6. Security & Admin Audit (Part 7)

Tested against the real Worker handler (`worker/index.ts`) in an isolated mock-D1 environment (`fullQaAudit.test.ts` + `worker/__tests__/admin.test.ts` + `worker/__tests__/api.test.ts`):

- **Fail-Closed Admin Auth**: Unauthenticated requests to `/api/admin/overview` and `/api/admin/config` return `401`. Forged bearer tokens and spoofed headers (`X-Admin-Role: owner`, `X-User-Email`) are rejected with `401`.
- **Auth-Gated Social & Reward Endpoints**: Unauthenticated `/api/leaderboard?scope=friends` and `/api/rewards/ad-claim` return `401`.
- **SQL Injection Probe**: Malicious query string (`'; DROP TABLE users;--`) on `/api/leaderboard` is rejected safely via auth/parameterized queries with zero errors.
- **Hard AED 0 Free-Tier Ceilings**: Verified in `worker/__tests__/admin.test.ts` that admin config mutations cannot enable live billing or exceed global 8,000 Neurons/day cap.
- **Secrets Hygiene**: Zero credentials, API keys, or personal emails committed; `OWNER_ADMIN_UIDS` remains unset in production until the owner authorizes their real Firebase UID.

---

## 7. Performance & Concurrency Measurements (Part 8)

- **Isolated Worker Concurrency Benchmark** (50 simultaneous requests to `/api/health` and `/api/config/public` in `fullQaAudit.test.ts`):
  - **Error Rate**: `0 / 50 (0.0%)`
  - **p95 Latency**: `< 250 ms` (well under threshold in local isolated Worker harness)
- **Production Bundle Metrics (`npm run build`)**:
  - Build time: `2.35 s`
  - Main JS chunk (`dist/assets/index-*.js`): `1,579.67 kB` raw / **`418.48 kB` gzip**
  - Lazy-loaded chunks: `AdminPage` (`8.50 kB` gzip), `FriendsPage` (`2.30 kB` gzip), `PremiumPreviewPage` (`1.06 kB` gzip), `SpeakingLabPage` (`12.27 kB` gzip), `audioInlineBundle` (`5,466.01 kB` gzip — never loaded in initial boot!).
  - PWA Precache: `21 entries (1,894.20 KiB)`.
- **Theoretical Free-Tier Bottleneck Note**: Cloudflare D1 Free (5M reads/day, 100K writes/day) and Workers Free (100K req/day) comfortably support private beta (dozens to low hundreds of daily learners). Cloudflare Workers AI Free (10,000 Neurons/day, capped at 8,000 Neurons/day in app) supports ~65–80 short speaking attempts/day globally at AED 0.

---

## 8. UI, Multi-Viewport & Accessibility Audit (Part 9)

- **Viewports Tested**: `320×568`, `375×667`, `390×844`, `430×932`, `768×1024`, `1280×800` across `Dashboard`, `Review`, `Vocabulary`, `Settings`, and `Auth`.
- **Results**: `0` horizontal overflow in both **Light** and **Dark** themes across all 6 viewports; `0` broken images; `0` console/page errors; `data-theme="light"` confirmed as default for new visitors.

---

## 9. Issues Discovered, Classified & Fixed (Part 10)

| ID | Severity | Issue Discovered During Audit | Resolution |
| :--- | :--- | :--- | :--- |
| QA-01 | **P1** | Chapter 1 Unit 3 reading lesson referenced `ms-my-di-mana-stesen-lrt` which was absent from `STATIC_AUDIO_MANIFEST` (`350/351` active). | Updated to verified existing clip `ms-my-tumpang-tanya-lrt` → `350/350 (100.0%)` active & verified in `dist/`. |
| QA-02 | **P2** | `LessonPage.tsx` used `<BookOpen />` for the new `Read & Understand` badge before importing `BookOpen` from `lucide-react`. | Added `BookOpen` import; verified by `npm run typecheck` and live Chromium reading walkthrough. |
| QA-03 | **P2** | Programmatic 1,614-exercise walkthrough highlighted that hyphenated (`Sama-sama`) and apostrophe (`o'clock`) answers require punctuation-aware single-edit testing; confirmed evaluator correctly accepts 1-edit `"At three oclock"` while rejecting 2-edit `"At three ocxock"`. | Documented & codified in `fullQaAudit.test.ts` regression suite. |
| QA-04 | **P3 (Open)** | Initial main JS bundle (`418.48 kB` gzip) includes both Chapters 1 & 2 curriculum modules eagerly; future Chapters 3–5 should be dynamically imported per chapter to prevent initial bundle growth. | Tracked for Chapter 3 sprint before adding Units 21–50. |

---

## 10. Honest Private Beta Readiness Assessment

**Verdict**: **Strong v1.0 Private Beta Candidate — NOT yet cleared for unrestricted public launch.**

**What is Verified & Ready for Private Beta**:
- 2 complete chapters (20 units, 312 playable lessons, 1,614 exercises, 40 grammar lessons, 40 Read & Understand lessons, 44 listening lessons, 44 beta speaking exercises) with 100% verified free-tier audio (`351` MP3s) and 130 passing automated tests across 23 suites.
- Fail-closed admin dashboard, safe friends/leaderboards, per-chapter offline downloads, and AED 0 free-tier ceilings.

**What Still Requires Owner / Human Verification Before Public Launch**:
1. **Physical Smartphone Testing**: Real iPhone Safari, installed iOS PWA, and Android Chrome testing (`docs/MOBILE_TESTING_CHECKLIST.md`) — especially silent-switch audio playback, post-microphone speaker routing, real Google OAuth sign-in, and real microphone speaking exercises.
2. **Owner Admin Authorization**: Set `OWNER_ADMIN_UIDS` Wrangler secret with your real Firebase UID.
3. **Native Malaysian Linguistic Review**: All 312 lessons and 623 vocabulary items carry `reviewStatus: 'REVIEW_REQUIRED'` in `docs/CURRICULUM_REVIEW_QUEUE.md` and have **not** yet been certified by a native Malaysian educator.
4. **Live Authenticated E2E Cloud Sync / Account Deletion**: Verified via unit/Worker tests; live Firebase Auth sign-in, cross-device sync, and real test-account deletion should be verified once with a real Firebase test account.
5. **Advertising & Legal Approval**: Live rewarded ads remain **OFF** (`liveRewardedAdsEnabled: false`). Custom domain evaluation, Google Ad Manager approval, and legal review of draft `PrivacyPage.tsx` / `TermsPage.tsx` remain required before public monetization.
