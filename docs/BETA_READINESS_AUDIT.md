# LearnMalayLah — Private Beta Readiness Audit & Soft-Launch Checklist

**Audit Date**: 2026-12-28  
**Baseline Checkpoint**: `main` (48 playable lessons, 192 verified MP3 clips, AED 0 incremental spend)  
**Scope**: Audit of all private beta readiness requirements without enabling paid services, ads, mandatory registration, or live tracking analytics.

---

## 1. Beta Readiness Audit Matrix

| Area | Status | Current Implementation | Gap / Action Needed | Blocks Private Beta? |
| :--- | :--- | :--- | :--- | :---: |
| **Course Onboarding** | **Ready** | 3-screen mobile-first flow (Welcome → Language Choice → Daily Goal), returning-learner bypass, Settings-only course switching | None | **No** |
| **Guest Progress Persistence** | **Ready** | Local-first IndexedDB (`DB_VERSION = 2`) with `localStorage` fallback, non-destructive `v1→v2` + `LEGACY_LESSON_SPLIT_MAP` migrations, versioned JSON Export/Import with duplicate-proof Merge | None | **No** |
| **Optional Account & Cloud Sync Readiness** | **Architecture Ready (Deferred)** | Documented Supabase schema & merge blueprint in `docs/ARCHITECTURE.md`; local guest progress already structured for future sync | Do not enable until post-beta validation; keep guest mode 100% default | **No** |
| **Feedback & Bug Reporting** | **Ready (`v0.9.0-beta.1`)** | Lightweight zero-PII `BetaFeedbackModal` accessible from Settings → About and every Lesson topbar (`Flag` button), auto-populating lesson/exercise IDs & app version with 1-tap structured clipboard copy + free GitHub Issue fallback | None for private beta | **No** |
| **Privacy Policy & Terms** | **Draft Ready (Pending Owner Review)** | Plain-language in-app `/#/privacy` and `/#/terms` pages linked from Landing footer & Settings → About, accurately describing IndexedDB local storage, offline caches, Cloudflare static hosting, and data clearing — clearly marked *Draft — Pending Owner Review* | Owner review & legal sign-off before public launch | **OK for Private Beta / Owner Review before Public** |
| **Privacy-Conscious Analytics** | **Intentionally Off** | Zero trackers, zero cookies, zero third-party scripts (per Data Minimization rule) | Keep disabled until founder approves an explicit privacy-first option (e.g., Cloudflare Web Analytics, cookieless, AED 0) | **No** |
| **PWA Installation** | **Ready (Needs Physical iPhone Check)** | `manifest.webmanifest`, `vite-plugin-pwa`, `pwaInstall.ts` (`beforeinstallprompt` + standalone detection), and 6-step visual iOS Safari `InstallAppModal` on Landing, Onboarding & Settings | Verify Add to Home Screen icon & launch on physical iPhone Safari and Android Chrome | **Verify on Real Device** |
| **Offline Learning** | **Ready (Needs Physical iPhone Check)** | Explicit Settings → Offline Learning downloader (`learnmalaylah-audio-v4`, `2026-12-28-v3`), HTTP `200` complete-body caching into Workbox Range-enabled `CacheFirst` (`206` safe for iOS Safari), resume support, honest eviction notice | Verify Download → Airplane Mode → close/reopen PWA → Listen & Learn playback on physical iPhone & Android | **Verify on Real Device** |
| **Curriculum & Audio Review** | **In Progress (Tracked Honestly)** | All 48 lessons, 135 vocab items carry `reviewStatus: 'REVIEW_REQUIRED'`; all 192 MP3s passed automated verbatim audit & are inspectable in `/#/audio-review` (`PENDING_HUMAN_REVIEW`) | Complete native Malaysian Malay speaker spot-check of Units 1–3 & Listen & Learn recordings before public launch; clearly disclose beta status to private testers | **Blocker for Public Launch / Disclosed OK for Private Beta** |
| **Deployment Reliability** | **Ready** | Automated `npm run build` (`vite build` + `Workbox`), Cloudflare Workers static asset deployment from `origin/main`, 100% `dist/audio/` verification script (`npm run audio:validate -- --check-dist`) | Verify live Cloudflare production URL serves `200 OK` and `206 Partial Content` on `/audio/*.mp3` after push | **Verify Live Deploy** |

---

## 2. Genuine Blockers vs. Non-Blockers for Private Beta

### Before Inviting First 5–20 Private Beta Testers (Friends / Family / Early Learners)
1. **Physical iPhone & Android Smoke Test** (Checklist below): Confirm live Cloudflare URL audio playback, Listen & Learn normal/slow speed, Add to Home Screen, and Airplane Mode offline playback.
2. **Add Lightweight Tester Feedback Link (AED 0)**: A single link in Settings → About pointing to a free feedback form or email so testers can report pronunciation or UI bugs in one tap.

### Before Public Soft-Launch (Post-Beta)
1. **Native Malaysian Educator Review Sign-Off**: Review `docs/CURRICULUM_REVIEW_QUEUE.md` (48 lessons, 135 vocab) and `/#/audio-review` (192 clips) to move verified items from `REVIEW_REQUIRED` → `NATIVE_REVIEWED`.
2. **Standalone Privacy Policy & Terms Modal/Route**: Simple plain-language legal notice linked from Landing and Settings.
3. **Commercial Audio Licensing Verification**: Before monetizing in EEA/UK/Switzerland, migrate audio synthesis to Paid Tier / Azure Speech / native Malaysian speaker recordings per `docs/DECISIONS.md` (ADR-015).

---

## 3. Concise Physical iPhone & Android Tester Checklist

1. **Install & Launch**: Open the live production URL in Safari (iPhone) or Chrome (Android). Tap **Download App** → follow **Add to Home Screen** → open from the Home Screen icon → confirm **Download App** hides automatically in standalone mode.
2. **Onboarding & Roadmap**: Complete 3-step onboarding → scroll Units 1–3 on `/#/learn` → confirm circular lessons, rounded-square **Grammar (`G`)** nodes, and blue **Listen & Learn (`L`)** headphones nodes render cleanly with zero horizontal scroll.
3. **Lesson Intro & Exercises**: Open Lesson 1 → verify **Learn More** is clearly visible above **Begin Lesson** and expands cleanly → complete Lesson 1 → verify XP, streak, Rimau reactions, temporary celebrations, and unlocked words in **Vocabulary**.
4. **Listen & Learn Audio**: Unlock or reach Lesson 11 (*Listen & Learn: Greetings & Introductions*) → test **Listen**, **Slow (0.72×)**, **Pause/Resume**, **Replay**, and tappable underlined words (`Saya`, `nak`, `air`) → confirm clear pronunciation, no overlapping audio, and translation appearing only *after* checking your answer.
5. **Offline Airplane Mode**: Go to **Settings → Offline Learning** → tap **Download for Offline Learning** (`192` clips, `~2.59 MB`) → enable **Airplane Mode** → force-close and reopen the installed app → open a lesson and play Normal + Slow audio offline.
6. **Backup & Restore**: Export progress JSON in **Settings → Progress & Data** → verify import preview + Merge works cleanly.
7. **Theme & Haptics**: Toggle **Dark Mode** in Settings and note whether vibration triggers on Android Chrome (expected silent/no-op on iOS Safari).

---

## 4. Proposed Implementation Plan for Remaining Pre-Beta Infrastructure (AED 0)

1. **Phase A (30 min, AED 0)**: Add a **Send Beta Feedback** button in Settings → About (configurable URL/mailto) + plain-language **Privacy & Terms** modal accessible from Landing footer and Settings.
2. **Phase B (Human Review, AED 0)**: Founder + native Malaysian reviewers audit flagged/priority clips in `/#/audio-review`, export JSON decisions, and regenerate only flagged clips with `npm run audio:sync`.
3. **Phase C (Post-Beta Validation, AED 0)**: Only if beta testers request cross-device sync, enable optional Supabase guest-to-account sync per `docs/ARCHITECTURE.md` (never mandatory).
