# LearnMalayLah — Independent Curriculum Quality & Automated QA Report (2026-12-29)

**Scope**: All **312 lessons** (`157` EN→MS, `155` MS→EN), **1,614 exercises**, **623 vocabulary items**, **44 AI speaking exercises**, **351 MP3 audio recordings**, evaluator typo tolerance, automated user journeys, isolated Worker + D1 admin QA, and accessibility checks.  
**Expenditure**: **AED 0** (all production safety guards preserved).  
**Provisional Content Notice**: All AI-generated curriculum items retain `reviewStatus: 'REVIEW_REQUIRED'` until reviewed by native Malaysian educators. No CEFR certification is claimed.

---

## 1. Prioritized Findings & Resolutions

| Severity | ID | Area | Finding | Status |
| :--- | :--- | :--- | :--- | :--- |
| **CRITICAL** | QA-01 | Curriculum (`ms-en-u1-g1-ex6`) | Word-match exercise had duplicate right-side label `'are'` on two distinct pairs (`p3: We (Kita / Kami) -> are` and `p4: They (Mereka) -> are`), causing learners who matched `We` to `p4`'s `'are'` to be unfairly marked wrong. | **FIXED** (`src/curriculum/courses/ms-en-unit1-grammar.ts`) + permanent uniqueness guard added to `src/curriculum/__tests__/curriculum.test.ts`. |
| **HIGH** | QA-02 | Evaluator Typo Tolerance (`src/engine/evaluator.ts`) | Typo tolerance accepted **11 meaning-changing minimal pairs** as `"Almost perfect!"`: `mahu/tahu`, `kami/kamu`, `kita/kota`, `saya/kaya`, `hari/hati`, `bapa/bawa`, `kopi/topi`, `kaki/kami`, `tidur/timur`, `thank/think`, `train/rain`. | **FIXED** — added all 15 Malay & English minimal pairs (`makan/makam`, `minum/minat`, `lima/lama`, `kiri/kari`, plus the 11 above) to `PROTECTED_CONFUSABLE_TUPLES` with regression tests in `src/engine/__tests__/evaluator.test.ts`. |
| **MEDIUM** | QA-03 | Linguistic Authenticity (All 312 Lessons) | Automated structural audit passed with `0` duplicate MCQ labels, `0` multi-valid MCQ/fill-blank distractors, `0` Indonesian comparison leaks, `0` broken answer keys, `0` missing reading passages, and `0` exercises repeated 3+ times. However, subtle colloquial register nuances and cultural tone require **native Malaysian speaker review**. | **FLAGGED FOR HUMAN REVIEW** (`docs/CURRICULUM_REVIEW_QUEUE.md`; all items remain `REVIEW_REQUIRED`). |
| **MEDIUM** | QA-04 | Cross-Browser & Physical Smartphone Testing | Automated Vitest/jsdom suites (27 files, 148 tests) + prior Chromium mobile/desktop preview checks verified end-to-end journeys, but **Firefox, WebKit, and physical iPhone Safari / Android Chrome hardware** (real microphone recording, iOS `<audio>` autoplay/Range playback, installed PWA standalone mode) cannot be verified inside this Linux cloud VM without Playwright browser binaries or physical devices. | **OPEN — OWNER PHYSICAL-DEVICE QA** (`docs/MOBILE_TESTING_CHECKLIST.md`, `docs/PRIVATE_BETA_TESTER_GUIDE.md`). |
| **LOW** | QA-05 | Dev-Only Dependency Audit | `npm audit --omit=dev` reports **0 production vulnerabilities**. `npm audit` reports 4 dev-only moderate advisories in `vite-plugin-pwa@2.0.0 → workbox-build@7.4.1 → glob@11.1.0 / minimatch@10.2.6` (build-time only; zero runtime exposure). | **DOCUMENTED** (`NEXT_TASK.md`; intentionally avoided `npm audit fix --force` which breaks Vite 8). |

---

## 2. Audio Quality Audit (All 351 MP3 Recordings)

Inspected every MP3 file in `public/audio/{ms-MY,en-US}/` using `ffmpeg -af volumedetect` and `scripts/audio/validate.mjs --check-dist`:
- **Files Parsed**: **351 / 351** (`201 ms-MY` Kore, `150 en-US` Aoede) — `0` corrupt, `0` missing in `dist/audio/`.
- **Coverage**: `352/352` references (`100.0%`), `623/623` vocabulary audio, `1,550/1,550` exercise audio, `242/242` listening audio.
- **Duration Range**: `0.41s` – `12.86s` (`0` unusually short `< 0.30s`, `0` unusually long `> 15.0s`).
- **Loudness & Clipping**: Mean `-24.9 dBFS` to `-12.9 dBFS` (average `-17.5 dBFS`), **`0` silent/too-quiet** (`< -35 dBFS`), **`0` clipped** (`>= -0.1 dBFS`).
- **Playback Speeds**: Normal (`1.0×`) and Slow (`0.72×`) verified in `src/engine/__tests__/speech.test.ts` and `AudioButton` controls.
- **Human Review Still Required**: Automated acoustics cannot verify subtle Malaysian syllable stress or natural prosody; all 351 clips remain reviewable at `/#/audio-review`.

---

## 3. Automated User Journeys & Accessibility Verification

All journeys below are covered by **27 automated Vitest test suites (148 tests)** using jsdom + isolated ephemeral SQLite D1 (`node:sqlite`), clearly distinguished from physical smartphone testing:
- **Guest Onboarding & Unit 1 Restrictions**: `src/engine/__tests__/preBetaRefinements.test.tsx`, `src/App.test.tsx`.
- **Chapter Progression & Lock Guards**: `src/engine/__tests__/progression.test.tsx`, `src/curriculum/__tests__/curriculum.test.ts`.
- **Reading, Listening, Grammar & Speaking**: `src/engine/__tests__/sprintQuality.test.tsx`, `src/ai/speech/__tests__/lessonSpeakingIntegration.test.tsx`, `src/ai/speech/__tests__/onlineSpeaking.test.tsx`.
- **Hearts, Recovery Practice & Simulated Ads (SSV Block)**: `src/engine/__tests__/heartsAndAds.test.ts`, `src/engine/__tests__/rewardedAdsAdapter.test.ts`.
- **Accounts, Cloud Sync, Friends, Leaderboards & Account Deletion**: `worker/__tests__/authenticatedIntegration.test.ts`, `src/engine/__tests__/fullQaAudit.test.ts`.
- **Owner Admin Dashboard (CSV/JSON, Audio Overrides, Maintenance Mode, Suspension, Audit Logs)**: `worker/__tests__/adminDashboardQa.test.ts`, `src/engine/__tests__/ownerIndependence.test.ts`.
- **Accessibility & Resilience Baseline**: Global `:focus-visible` focus rings, `prefers-reduced-motion` + user reduced-motion toggle (`data-reduced-motion="true"`), `7` `aria-live` regions, `21` `<main>` landmarks, `0` icon-only `<button>` elements missing `aria-label`, and top-level `AppErrorBoundary`.
