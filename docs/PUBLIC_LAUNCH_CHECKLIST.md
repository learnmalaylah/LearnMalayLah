# LearnMalayLah — Public Launch Readiness Checklist (`docs/PUBLIC_LAUNCH_CHECKLIST.md`)

> **Current Stage**: Private Beta (`v0.9.0-beta.1`) on `https://learnmalaylah.learnmalaylah.workers.dev` (AED 0).
> Items marked `[x]` are verified via automated tests, builds, or live API checks. Items marked `[ ]` require owner action, physical smartphone testing, human linguistic/legal review, or external provider approval.

## 1. Curriculum & Audio Quality
- [x] **5-Chapter Architecture** with **2 Published Chapters** (`Chapter 1: Selamat Datang!` Units 1–10; `Chapter 2: Jom Belajar!` Units 11–20; 3 Coming Soon Chapters 3–5)
- [x] **312 playable lessons** (`157 EN→MS`, `155 MS→EN`), **1,614 exercises**, **623 vocabulary items**, **40 Grammar**, **40 Read & Understand**, **44 Listen & Learn**, and **44 AI Speaking** exercises
- [x] **100% audio clip coverage** verified via `npm run audio:validate -- --check-dist` (**351 valid MP3s**, `201` Kore `ms-MY` + `150` Aoede `en-US`, `0` corrupt, `0` silent)
- [ ] Native Malaysian educator linguistic review of `docs/CURRICULUM_REVIEW_QUEUE.md` (all 623 vocab & 312 lessons currently `REVIEW_REQUIRED`)
- [ ] Human spot-check sign-off of 351 clips in `/#/admin` → Audio Review

## 2. Owner Operations, Security & Infrastructure
- [x] Automated verification green: `typecheck`, `lint`, **27/27 Vitest suites (149/149 tests)**, `curriculum:validate`, `audio:validate`, production `vite build` (`-96%` entry JS bundle via code splitting)
- [x] Independent curriculum, evaluator minimal-pair, and 351-MP3 `ffmpeg` audio quality audit completed (`docs/CURRICULUM_AND_QA_AUDIT_2026_12_29.md`)
- [x] Fail-closed `/api/admin/*` routes, isolated SQLite D1 QA suite, audit logging, and hard AED 0 runtime config ceilings verified
- [x] 4 original 5-second animated Rimau house test ads (`Heart Rescue`, `Discover Malaysia`, `Speak With Confidence`, `Streak Celebration`) live for Private Beta demo verification with **0** commercial ad SDKs
- [x] Server-side `REWARDED_AD_SSV_ENABLED` guard blocks client-forged rewarded ad claims (`403`) while keeping Free Practice (`+2` hearts) and 60-min auto-refill open
- [x] Recovery rollback tags preserved (`stable-private-beta-2026-12-29`, `pre-final-beta-release-2026-12-29`, `pre-sprint-main-backup-2026-12-28`)
- [x] Edge `Cache-Control: no-cache, no-store, must-revalidate` on `sw.js`, `PwaUpdateBanner`, and chunk-error recovery live
- [ ] Authorize owner Firebase UID via `npx wrangler secret put OWNER_ADMIN_UIDS`
- [ ] Confirm Google Cloud Console browser API key restrictions (`docs/AUTHENTICATION_SETUP.md`)

## 3. Physical Smartphone & Private Beta Verification
- [ ] Physical iPhone Safari + Installed iOS PWA verification (`docs/MOBILE_TESTING_CHECKLIST.md`) — onboarding, Google/Email auth, silent-mode audio, mic capture/release, offline mode, PWA update banner
- [ ] Physical Android Chrome + Installed Android PWA verification
- [ ] Collect feedback from invited family/friends using `docs/PRIVATE_BETA_TESTER_GUIDE.md` and `docs/MARKETING_LAUNCH_KIT.md`
- [ ] Only after real phone checks pass: switch `REQUIRE_BETA_ALLOWLIST` from `"true"` to `"false"` on `workers/speaking-api`

## 4. Legal, Privacy & Future Monetization
- [ ] Owner + legal counsel review of `PrivacyPage.tsx`, `TermsPage.tsx`, and flagged gaps in `docs/PRIVACY_AND_LEGAL_READINESS.md` (remove draft banner only once approved)
- [x] Live rewarded ads and payments strictly OFF during Private Beta (`liveRewardedAdsEnabled: false`, `REWARDED_AD_SSV_ENABLED` unset)
- [ ] Post-beta custom domain + verified `public/ads.txt` + approved Google Ad Manager account + **cryptographic Server-Side Verification (SSV)** implemented before enabling live rewarded ads (`docs/ADVERTISING_SETUP.md`)
- [ ] Hold public promotion (`docs/MARKETING_LAUNCH_KIT.md` Sections 4–6) until physical QA, linguistic review, and legal sign-off are complete
