# LearnMalayLah — Next Task & Post-Subscription Checkpoint (`NEXT_TASK.md`)

**Last Updated**: 2026-12-30  
**Release State**: Final Private Beta Ready (`v0.9.1-beta`)
**Canonical Branch**: `main`  
**Recovery Rollback Tags**:
- `rewarded-ads-v2-2026-12-30` (7-state ad completion-loop fix, articulated cartoon Rimau ads, 4 original music + SFX + Aoede voice-over MP3 soundtracks)
- `adaptive-ai-speaking-2026-12-30` (`397de1c`, adaptive free-tier Google AI speaking + `/#/admin` analytics live)
- `final-private-beta-ready-2026-12-30` (final private-beta QA polish, Chapters 3–5 roadmap, owner checklist, marketing & migration kits)
- `release-v0.9.1-beta-ads-2026-12-29` (`5218a4c`, full-screen animated Rimau house test ads + UI redesign live on Cloudflare)
- `post-ui-redesign-2026-12-29` (`b9d4dd9`, after PR #1 UI redesign merge)
- `stable-private-beta-2026-12-29` (`4d42735`, pre-UI-redesign stable checkpoint)
- `pre-final-beta-release-2026-12-29` (`3a9a1f7`)
- `pre-sprint-main-backup-2026-12-28` (`4b607dc`)  
**Canonical Production Website**: `https://learnmalaylah.learnmalaylah.workers.dev`  
**Owner Admin Dashboard**: `https://learnmalaylah.learnmalaylah.workers.dev/#/admin`  
**Isolated AI Speaking API Worker**: `https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev`  
**Preserved Research Branches**: `feature/ai-speaking-integration`, `feature/ai-speech-experiments`  
**Total Additional Cost Incurred**: **AED 0**

---

## 1. Verified Production Inventory (2026-12-30)

- **Chapters & Units**: **2 Published Chapters** (`Chapter 1: Selamat Datang!` Units 1–10; `Chapter 2: Jom Belajar!` Units 11–20; Chapters 3–5 detailed in `docs/FUTURE_CURRICULUM_ROADMAP.md` for future Units 21–50), **20 Units per course**, signed-in Chapter 2 placement confirmation (zero XP/stamps/seals granted for skipped lessons), and collapsible roadmap units.
- **Curriculum**: **312 playable lessons** (**157** English → Malay, **155** Malay → English), **1,614 exercises**, **623 vocabulary items** (all `REVIEW_REQUIRED`), **40 Grammar lessons**, **40 Read & Understand lessons**, **44 Listen & Learn lessons**, **44 AI Speaking exercises**.
- **Audio**: **351 verified curriculum MP3 clips** (`201 ms-MY` Kore, `150 en-US` Aoede; `100.0%` coverage across 352 references, `0` corrupt, `0` silent, `0` clipped, `5,557.7 KB` total) **+ 4 original house ad soundtracks** (`public/audio/ads/ad-*.mp3`, ~40 KB each, 5.06s, original upbeat music + synchronized SFX + Aoede voice-over; `100.0%` validated in `dist/audio/`).
- **Full-Screen Animated Cartoon House Test Ads (v2)**: 4 original 5-second articulated-Rimau cartoon spots (`Heart Rescue`, `Discover Malaysia`, `Speak With Confidence`, `Streak Celebration`) in `ArticulatedRimau.tsx`, `HouseAdStage.tsx`, `RewardedAdModal.tsx`, `rewardedAdStateMachine.ts`, and `houseAdAudio.ts`. Driven by a one-way 7-state machine (`ready | playing | completed | claiming | claimed | cancelled | error`) that permanently stops playback upon completion (zero restart loops), supports retry with the exact same `transactionId`, restores exact lesson position on claim, pauses countdown + animation + audio on backgrounding, provides a discreet mute toggle + synchronized closed captions, and uses zero commercial ad SDKs (previewable in `/#/lab`).
- **Accessibility & Mobile QA Polish (2026-12-30)**: Live Chromium desktop (`1440×900`) & mobile (`390×844`) audit passed with `0` console errors, `0` broken images, and `0` horizontal overflow; fixed lesson topbar `Exit`/`Report`/Hearts touch targets to `44×44px` (`LessonPage.css`, `Hearts.css`) and prevented `"Start Lesson 1"` CTA wrapping on `390px` phones (`DashboardPage.css`).
- **Automated Verification**: `typecheck` (0 errors), `lint` (0 errors), **29/29 Vitest suites (173/173 tests passed)**, `curriculum:validate` (0 errors), `audio:validate -- --check-dist` (100% pass across curriculum + 4 house ad soundtracks), production `vite build` (0 `.onnx`/`.wasm`/`.bin` weights in `dist/`).
- **Launch, Roadmap & Owner Kits Ready**: `docs/OWNER_TESTING_CHECKLIST.md`, `docs/FUTURE_CURRICULUM_ROADMAP.md`, `docs/MARKETING_LAUNCH_KIT.md`, `docs/CURRICULUM_AND_QA_AUDIT_2026_12_29.md`, `docs/PRIVACY_AND_LEGAL_READINESS.md`, `docs/PRIVATE_BETA_TESTER_GUIDE.md`, `docs/MOBILE_TESTING_CHECKLIST.md`, `docs/ADVERTISING_SETUP.md`, and `docs/PUBLIC_LAUNCH_CHECKLIST.md`.
- **Performance & Bundle Splitting**: Route-level `React.lazy` + Rolldown `codeSplitting` reduced the main entry JS chunk by **96.0%** (`1,600.08 kB` → `63.36 kB`, gzip `424.43 kB` → `17.22 kB`) and initial CSS by **53.4%** (`81.73 kB` → `38.08 kB`). Every vendor, route, and curriculum chapter chunk is `< 290 kB` while Workbox precaches `66 entries (1,930 KiB)` with `skipWaiting: true` + `cleanupOutdatedCaches: true` and `/sw.js` served with `no-cache, no-store, must-revalidate`.
- **Dependency Security (`npm audit`)**: **0 production vulnerabilities** (`npm audit --omit=dev`). The 4 moderate advisories are strictly dev-only build-time dependencies in `vite-plugin-pwa@2.0.0` → `workbox-build@7.4.1` → `glob@11.1.0` / `minimatch@10.2.6` (zero runtime exposure; `npm audit fix --force` is intentionally avoided because it would downgrade `vite-plugin-pwa` to `1.1.0`, breaking Vite 8).
- **Owner Independence & Free-Tier Optimizations**: `/#/admin` → Curriculum supports **full 20-unit filtered CSV export** (Course / Chapter / Unit filters with automatic future Chapters 3–5 support via `CHAPTER_DEFINITIONS`), **complete lossless JSON curriculum backup** (preserving all 312 lessons, 1,614 exercises, 623 vocab, 40 reading passages, 44 listening lessons, and 44 speaking exercises), and **non-destructive live CSV publishing** (`applyPublishedCurriculumOverlay` preserves `code-managed-preserved` advanced exercises verbatim and never corrupts learner progress across publish/rollback). `/#/admin` → Audio supports direct `<= 128 KB` replacement uploads without Gemini TTS (`audio_overrides`), suspended users are enforced server-side (`403`), Maintenance Mode blocks learners while keeping `/#/admin` open, and public read endpoints use `Cache-Control: public, max-age=60` + client TTL/analytics deduplication (`docs/FREE_TIER_OPTIMIZATION.md`).
- **Adaptive Free-Tier AI Speaking (Google Sign-In)**: Enabled for all server-verified Google Sign-In accounts (`firebase.sign_in_provider === "google.com"`; guests and email/password accounts excluded) with a default & absolute ceiling of **2 attempts/user/day**, rolling 7-day adaptive forecast (`0`, `1`, or `2` locked at UTC midnight), intraday stability with immediate global cutoff (`<= 8,000 Neurons/day`, >= 20% free-tier reserve), per-user in-flight concurrency lock, fail-closed DO guard, and live `/#/admin` AI Speaking Analytics & Controls via free Cloudflare Service Binding (`SPEAKING_API`).
- **Security Hardening**: Fail-closed `/api/admin/*` (`OWNER_ADMIN_UIDS`), RS256 Firebase JWT + Google provider verification, server-authoritative XP & anti-cheat, Durable Object AI quota caps (`0–2/user/day` hard max 2, `8,000 Neurons/day`), and server-enforced `REWARDED_AD_SSV_ENABLED` guard blocking forgeable client-asserted live rewarded ad claims until cryptographic SSV is implemented.

---

## 2. Immediate Owner-Only Actions (Start With `docs/OWNER_TESTING_CHECKLIST.md`)

1. **Follow `docs/OWNER_TESTING_CHECKLIST.md`** — Single step-by-step beginner-friendly checklist covering all 8 owner steps:
   - Authorize your Owner Firebase UID (`OWNER_ADMIN_UIDS`) for `/#/admin`.
   - Verify Google Cloud Console browser API key restrictions (`docs/AUTHENTICATION_SETUP.md`).
   - Test on your physical iPhone (Safari + Add to Home Screen PWA), Android Chrome (if available), and computer.
   - Verify Google Sign-In, cross-device cloud sync, adaptive AI Speaking mic (`2/user/day` shared across devices + exhausted message + Type/Skip fallbacks), `/#/admin` AI Speaking Analytics, and all 4 animated house test ads.
   - Invite private beta testers (`docs/MARKETING_LAUNCH_KIT.md` + `docs/PRIVATE_BETA_TESTER_GUIDE.md`) and review reports in `/#/admin → Feedback`.
2. **Native Malaysian Linguistic & Audio Review**:
   - Review `docs/CURRICULUM_REVIEW_QUEUE.md` (312 lessons, 623 vocab — all currently `REVIEW_REQUIRED`) and `/#/audio-review` (351 clips).
3. **Legal & Pre-Public-Launch Gate**:
   - Review draft `PrivacyPage.tsx`, `TermsPage.tsx`, and `docs/PRIVACY_AND_LEGAL_READINESS.md`, then work through `docs/PUBLIC_LAUNCH_CHECKLIST.md`. Keep real ads and payments OFF until custom domain + GAM approval + cryptographic SSV are completed.

---

## 3. Resuming Later With Free Antigravity or Another Coding Assistant

Start any new session by saying:
> *"Read `AGENTS.md`, `docs/START_HERE.md`, `NEXT_TASK.md`, `docs/OWNER_MANUAL.md`, and `docs/FUTURE_CURRICULUM_ROADMAP.md` on `main`. Then help me with `<your next goal>` while preserving AED 0 spend and running all verification checks."*
