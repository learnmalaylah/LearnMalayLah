# LearnMalayLah — Next Task & Operations Checkpoint (`NEXT_TASK.md`)

**Last Updated**: 2026-12-29  
**Canonical Branch**: `main`  
**Rollback Tag**: `pre-sprint-main-backup-2026-12-28` (`4b607dc`)  
**Production Website**: https://learnmalaylah.learnmalaylah.workers.dev (Worker Version `41e0d70c-78f0-4bce-b1c2-bd19f511437c`)  
**Owner Admin Dashboard**: https://learnmalaylah.learnmalaylah.workers.dev/#/admin  
**Speaking API Worker**: https://learnmalaylah-speaking-lab-api.learnmalaylah.workers.dev  
**Historical Branches Preserved**: `feature/ai-speaking-integration`, `feature/ai-speech-experiments`  
**Total Additional Cost Incurred**: **AED 0**

---

## Completed Milestones (5-Chapter Architecture + Chapters 1 & 2 Live)

- **5-Chapter Course Architecture (`A1 → A2 → B1`)**:
  - **Published Chapters**: **2** (`Chapter 1: Selamat Datang!` Units 1–10 · A1 Foundations; `Chapter 2: Jom Belajar!` Units 11–20 · A1 Applied)
  - **Coming Soon Chapters**: **3** (`Chapter 3` Units 21–30 · A2 Foundations; `Chapter 4` Units 31–40 · A2 Applied; `Chapter 5` Units 41–50 · B1 Intermediate — zero incomplete lessons published)
  - **Published Units**: **20** per course (Units 1–20), **0 draft units**
  - **Playable Lessons**: **292 total** (**147** English → Malay, **145** Malay → English)
  - **Exercises**: **1,514** across all 11 exercise types + **44** AI speaking exercises (22 lessons across Units 1–20)
  - **Vocabulary**: **583** unlocked-by-completion items (all tagged `REVIEW_REQUIRED` pending native educator review)
  - **Dedicated Grammar Lessons**: **40** (20 English → Malay, 20 Malay → English)
  - **Listen & Learn Story/Dialogue Lessons**: **44** (22 English → Malay, 22 Malay → English)
  - **Malaysian Adventure Roadmap**: One roadmap displayed per chapter, 20 Malaysian destinations & Travel Passport stamps (`MY-KUL-01` through `MY-PUT-20`) + 5 Chapter Mastery Seals (`MY-CH1-A1` through `MY-CH5-B1`) with honest CEFR target disclaimers.
- **100% Free-Tier Curriculum Audio Coverage**:
  - **351 verified MP3 clips** (201 `ms-MY` Kore voice, 150 `en-US` Aoede voice; 0 corrupt, 0 silent, 5,557.7 KB total)
  - `npm run audio:validate -- --check-dist`: **100.0% coverage** across vocabulary (583/583), exercises (1,450/1,450), and listening (242/242)
  - Individual Chapter 1 & Chapter 2 offline downloads added in `SettingsPage.tsx` (`downloadChapterForOffline`).
- **Chapter Unlocking & Route Protection**:
  - Guests remain limited to Unit 1; registered users open Chapter 1 (Units 1–10) with independent first-lesson access; completing Chapter 1 unlocks Chapter 2 (Units 11–20) with independent first-lesson access; direct URL navigation to locked Chapter 2 stops is cleanly blocked; English & Malay progress stay independent.

---

## Immediate Owner Actions Required (One-Time, AED 0)

1. **Authorize your Firebase UID for `/#/admin`** (fail-closed by design):
   - Sign in at https://learnmalaylah.learnmalaylah.workers.dev/#/admin — copy your Firebase UID from the 403 screen.
   - Run once: `CLOUDFLARE_ACCOUNT_ID=3ddb499a5adc63d83f23077e65f3fc05 npx wrangler secret put OWNER_ADMIN_UIDS`
2. **Complete Physical Smartphone Testing** using `docs/MOBILE_TESTING_CHECKLIST.md` on iPhone Safari, installed iOS PWA, and Android Chrome (silent-mode playback, post-mic speaker routing, Google sign-in, speaking exercises, chapter selector, offline chapter downloads).
3. **Public Speaking Activation (only after phone tests pass)**: Set `REQUIRE_BETA_ALLOWLIST=false` in `workers/speaking-api`.
4. **Native Linguistic & Legal Review**: Review `docs/CURRICULUM_REVIEW_QUEUE.md` (583 vocab items & 292 lessons marked `REVIEW_REQUIRED`), `docs/PUBLIC_LAUNCH_CHECKLIST.md`, and draft Privacy/Terms pages. Live rewarded ads remain OFF.
