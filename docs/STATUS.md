# LearnMalayLah — Project Status Checkpoint

**Last Updated**: 2026-12-28  
**Current Phase**: Milestones 1–4 + Adventure Roadmap + Simplified UX/Offline + Microlearning/Grammar + Guided Listen & Learn & Pre-Beta Audit Sprint completed  
**Incremental Spend**: AED 0  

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
  - Added plain-language **Draft Privacy Policy** (`/#/privacy`) and **Draft Terms of Use** (`/#/terms`) clearly marked *Draft — Pending Owner Review*, accurately describing local-first IndexedDB storage, offline caches, Cloudflare static hosting, and data clearing.
  - Added discreet `v0.9.0-beta.1 · Private Beta` indicator in Settings → About & Landing footer, dynamic Settings offline counts (`48 lessons / 192 clips`), and [PRIVATE_BETA_TESTER_GUIDE.md](docs/PRIVATE_BETA_TESTER_GUIDE.md) with iPhone/Android install steps and a 10-question tester questionnaire.

---

## 2. Verification Summary (2026-12-28)

| Check | Result |
| :--- | :--- |
| `npm run curriculum:validate` | Pass — **48 playable lessons** (`25 EN→MS`, `23 MS→EN`), **`294` exercises** (`11` types incl. `50` `guided-listening`), **`135` vocabulary items**, `39` illustrations (`37` used), `0` errors |
| `npm run audio:validate -- --check-dist` | Pass — **`193/193` (`100.0%`)** unique refs, **`135/135` (`100%`)** vocab, **`264/264` (`100%`)** spoken exercises, **`86/86` (`100%`)** listening, **`192` valid MP3s** (`0` corrupt, `0` silent, `2,589.6 KB` total, all present in `dist/audio/`) |
| `npm run audio:audit-accuracy` | Pass — **`193`** audited via `gemini-3.5-flash-lite` verbatim transcription (`191` exact string matches + `2` numeric ASR formatting equivalences; triage evidence only — all clips tracked as `PENDING_HUMAN_REVIEW` in `/#/audio-review`) |
| `node scripts/audio/align-phrases.mjs` | Pass — **`25 / 50`** verified acoustic phrase/turn alignments (`ffmpeg silencedetect`) + **`25 / 50`** honest static transcripts (`0` fabricated word timings) |
| `npm run lint` & `npm run typecheck` | Pass (0 ESLint errors, 0 TypeScript errors) |
| `npm run test` | Pass (**10 test files, 53/53 Vitest tests passed** — including Beta Feedback modal, Draft Privacy & Terms pages, Listen & Learn, 48-lesson progression, 192-clip offline downloader, and backup merge) |
| `npm run build` | Pass (`1.64s`, `index.css` `13.45 kB` gzip, `index.js` `263.40 kB` gzip, `12` PWA precache entries / `1049.22 KiB` + Range-enabled `learnmalaylah-audio-v4`) |
| Remote Production Browser QA (`320×568`, `375×812`, `390×844`, `430×932`, `1280×800` on `vite preview`) | Pass — verified blue headphones (`L`) roadmap nodes, `0px` horizontal overflow across all 5 widths, Listen & Learn Intro (`Learn More` cleared above dock), equal `147×48px` Listen & Slow buttons, `44×44px` Replay, tappable words, pre-submission translation hiding & missing-word `_____` masking, Dialogue speaker tags, Dark Mode contrast, `/#/audio-review` (`193` clips & `25` `Phrase Sync` badges), and direct `curl` `HTTP 200` + `HTTP 206 Partial Content` on MP3s. |
| Live Cloudflare URL & Physical iPhone / Android Hardware Verification | **Requires owner verification on real devices** — live Cloudflare URL is configured in Cloudflare dashboard (outside repo/sandbox network); follow `docs/PRIVATE_BETA_TESTER_GUIDE.md` on physical iPhone Safari & Android Chrome after deploy |

---

## 3. Next Steps

1. **Physical Phone Verification (iPhone & Android)**: Execute the 7-step checklist in `docs/BETA_READINESS_AUDIT.md` (Add to Home Screen, Listen & Learn normal/slow/pause/tappable words, Offline Download `learnmalaylah-audio-v4` → Airplane Mode, and haptics).
2. **Lightweight Pre-Beta Polish (Optional, AED 0)**: Add a simple Feedback link in Settings → About and standalone Privacy/Terms modal before inviting wider external beta testers.
3. **Human Audio & Native Malaysian Educator Review**: Spot-check and sign off recordings in `/#/audio-review` (`192` clips) and `docs/CURRICULUM_REVIEW_QUEUE.md` (`48` lessons, `135` vocabulary items) before public launch.
4. **Optional Colab NVIDIA GPU Artwork Upgrade**: Second agent (`feature/ai-speech-experiments`) can consume `docs/ILLUSTRATION_MANIFEST.json` and `docs/ROADMAP_ILLUSTRATION_MANIFEST.json`.





