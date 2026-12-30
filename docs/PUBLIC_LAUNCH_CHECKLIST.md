# LearnMalayLah — Public Launch Readiness Checklist (`docs/PUBLIC_LAUNCH_CHECKLIST.md`)

> **Current Stage**: Private Beta (`v0.9.1-beta`) on `https://learnmalaylah.learnmalaylah.workers.dev` (AED 0).
> Items marked `[x]` are verified via automated tests, builds, or live API checks. Items marked `[ ]` require owner action, physical smartphone testing, human linguistic/legal review, or external provider approval.

## 1. Curriculum & Audio Quality
- [x] **5-Chapter Architecture** with **2 Published Chapters** (`Chapter 1: Selamat Datang!` Units 1–10; `Chapter 2: Jom Belajar!` Units 11–20; 3 Coming Soon Chapters 3–5)
- [x] **312 playable lessons** (`157 EN→MS`, `155 MS→EN`), **1,614 exercises**, **623 vocabulary items**, **40 Grammar**, **40 Read & Understand**, **44 Listen & Learn**, and **48 AI Speaking** exercises (including Displayed Unit 1 Lesson 4 in both courses)
- [x] **100% audio clip coverage** verified via `npm run audio:validate -- --check-dist` (**351 valid curriculum MP3s** + **4 house ad MP3s** + **16 celebration MP3s**, `0` corrupt, `0` silent)
- [ ] Native Malaysian educator linguistic review of `docs/CURRICULUM_REVIEW_QUEUE.md` (all 623 vocab & 312 lessons currently `REVIEW_REQUIRED`)
- [ ] Human spot-check sign-off of 351 clips in `/#/admin` → Audio Review

## 2. Owner Operations, Security & Infrastructure
- [x] Automated verification green: `typecheck`, `lint`, **36/36 Vitest suites (220/220 tests, re-verified from a fresh `git clone` + `npm ci` on 2026-12-30)**, `curriculum:validate`, `audio:validate`, production `vite build` (`-96%` entry JS bundle via code splitting), and fresh-checkout portability test
- [x] Independent curriculum, evaluator minimal-pair, and 351-MP3 `ffmpeg` audio quality audit completed (`docs/CURRICULUM_AND_QA_AUDIT_2026_12_29.md`)
- [x] Fail-closed `/api/admin/*` routes, isolated SQLite D1 QA suite, audit logging, and hard AED 0 runtime config ceilings verified
- [x] 4 original 5-second articulated Rimau house test ads (`Heart Rescue`, `Discover Malaysia`, `Speak With Confidence`, `Streak Celebration`) with 7-state completion-loop fix & **0** commercial ad SDKs
- [x] Server-side `REWARDED_AD_SSV_ENABLED` guard blocks client-forged rewarded ad claims (`403`) while keeping Free Heart Gift (`+2` hearts, unlimited in Private Beta), 3-combo (`+1`), and 60-min auto-refill open
- [x] Recovery rollback tags preserved (`final-subscription-handoff-v2-2026-12-30` (latest), `final-subscription-handoff-2026-12-30`, `speaking-private-beta-auto-2026-12-30`, `speaking-v2-2026-12-30`, `gamification-audio-sprint-2026-12-30`, `final-private-beta-ready-2026-12-30`, `pre-sprint-main-backup-2026-12-28`)
- [x] Edge `Cache-Control: no-cache, no-store, must-revalidate` on `sw.js`, `PwaUpdateBanner`, and chunk-error recovery live
- [ ] Authorize owner Firebase UID via `OWNER_ADMIN_UIDS` on **both** `learnmalaylah` and `learnmalaylah-speaking-lab-api`
- [ ] Confirm Google Cloud Console browser API key restrictions (`docs/AUTHENTICATION_SETUP.md`)

## 3. Physical Smartphone & Private Beta Verification
- [ ] Physical iPhone Safari + Installed iOS PWA verification (`docs/OWNER_TESTING_CHECKLIST.md`, `docs/MOBILE_TESTING_CHECKLIST.md`) — onboarding, Google/Email auth, silent-mode audio, Speaking V2 mic capture/release & Web Speech fallback, offline mode, PWA update banner
- [ ] Physical Android Chrome + Installed Android PWA verification
- [ ] Collect feedback from invited family/friends using `docs/PRIVATE_BETA_TESTER_GUIDE.md` and `docs/MARKETING_LAUNCH_KIT.md`
- [ ] Before public launch: toggle **Private Beta Mode** OFF in `/#/admin` → **AI & Settings** so ordinary Google learners automatically revert from **10/day** to the configurable public allowance (**3/day**, zero redeploy)

## 4. Legal, Privacy & Future Monetization
- [ ] Owner + legal counsel review of `PrivacyPage.tsx`, `TermsPage.tsx`, and flagged gaps in `docs/PRIVACY_AND_LEGAL_READINESS.md` (remove draft banner only once approved)
- [x] Live rewarded ads and payments strictly OFF during Private Beta (`liveRewardedAdsEnabled: false`, `REWARDED_AD_SSV_ENABLED` unset)
- [ ] Post-beta custom domain + verified `public/ads.txt` + approved Google Ad Manager account + **cryptographic Server-Side Verification (SSV)** implemented before enabling live rewarded ads (`docs/ADVERTISING_SETUP.md`)
- [ ] Hold public promotion (`docs/MARKETING_LAUNCH_KIT.md` Sections 4–6) until physical QA, linguistic review, and legal sign-off are complete


## 5. Practical Learning & Travel Companion Sign-off
- [ ] Native Malaysian review of the 104 phrasebook phrases (`src/curriculum/travelPhrasebook.ts`), 9 culture cards (`cultureCards.ts`) and the placement question set
- [ ] Physical-phone test of offline phrasebook audio caching (download → airplane mode → playback) and the placement flow
- [ ] Confirm placement wording clearly states it is a learning recommendation, not a certified CEFR exam
- [ ] Review Admin → Beta Insights after real testers have used the app; confirm it shows aggregate data only

## 6. Final Handoff Reminders
- [ ] Add GitHub Actions (or another gate) so tests run **before** Cloudflare Workers Builds deploys `main` (today every push to `main` deploys untested)
- [ ] Owner downloads offline backup archives and runs the MacBook backup commands in `docs/FINAL_SUBSCRIPTION_HANDOFF.md` §5; private D1 export stored outside Git
- [ ] Validate Whisper `ms-MY` accuracy with real Malaysian speakers before promoting AI speaking publicly
- [ ] Decide whether the owner-insights sample (150 most recent progress snapshots) is sufficient for public scale; otherwise add D1 aggregate tables
