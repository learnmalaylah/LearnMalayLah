# LearnMalayLah — Next Task & Operations Checkpoint (`NEXT_TASK.md`)

**Last Updated**: 2026-12-29  
**Canonical Branch**: `main`  
**Rollback Tag**: `pre-sprint-main-backup-2026-12-28` (`4b607dc`)  
**Production Website**: https://learnmalaylah.learnmalaylah.workers.dev (Worker Version `f03148a7-624e-4e79-889c-b88ab7ee5e09`)  
**Owner Admin Dashboard**: https://learnmalaylah.learnmalaylah.workers.dev/#/admin  
**Speaking API Worker**: https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev  
**Historical Branches Preserved**: `feature/ai-speaking-integration`, `feature/ai-speech-experiments`  
**Full QA Audit Report**: `docs/FULL_QA_STRESS_TEST_REPORT.md`  
**Total Additional Cost Incurred**: **AED 0**

---

## Completed Milestones (5-Chapter Architecture + Chapters 1 & 2 + Reading + Full QA Audit Live)

- **Published Chapters**: **2** (`Chapter 1: Selamat Datang!` Units 1–10 · A1 Foundations; `Chapter 2: Jom Belajar!` Units 11–20 · A1 Applied); **3 Coming Soon** (`Chapters 3–5` · A2/B1, 0 incomplete lessons)
- **Published Units**: **20** per course (Units 1–20), **0 draft units**
- **Playable Lessons**: **312 total** (**157** English → Malay, **155** Malay → English)
- **Exercises & Vocabulary**: **1,614 exercises** · **623 vocabulary items** (all `REVIEW_REQUIRED`) · **44 AI speaking exercises**
- **Specialized Lessons**: **40 Grammar** · **40 Read & Understand** (1 per unit, optional translation & audio) · **44 Listen & Learn**
- **100% Free-Tier Audio**: **351 verified MP3 clips** (`201 ms-MY` Kore, `150 en-US` Aoede; 0 corrupt, 0 silent, 100.0% coverage in `dist/`)
- **Independent QA Verification**: **23/23 Vitest files (130/130 tests)** including programmatic 312-lesson/1,614-exercise walkthrough, isolated Worker security & 50-request concurrency checks, and multi-browser (Chromium 159, Firefox 159, simulated Linux WebKit 27.2) + 6-viewport (320px–1280px, light & dark themes) + offline reading walkthrough.

---

## Immediate Owner Actions Required (One-Time, AED 0)

1. **Authorize your Firebase UID for `/#/admin`**: Visit https://learnmalaylah.learnmalaylah.workers.dev/#/admin, copy your UID from the fail-closed 403 screen, and run `CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put OWNER_ADMIN_UIDS`.
2. **Physical Smartphone Testing**: Test on physical iPhone Safari, installed iOS PWA, and Android Chrome (`docs/MOBILE_TESTING_CHECKLIST.md`).
3. **Public Speaking Activation (only after phone tests pass)**: Set `REQUIRE_BETA_ALLOWLIST=false` on `workers/speaking-api`.
4. **Native Linguistic & Legal Review**: Review `docs/CURRICULUM_REVIEW_QUEUE.md`, `docs/PUBLIC_LAUNCH_CHECKLIST.md`, and draft Privacy/Terms pages before public launch. Live rewarded ads remain OFF.
