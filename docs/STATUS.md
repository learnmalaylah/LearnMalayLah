# LearnMalayLah — Project Status Checkpoint

**Last Updated**: 2026-12-18  
**Current Phase**: Milestones 1–4 + Adventure Roadmap + Simplified UX/Offline + Educational Quality, Microlearning, Grammar, Audio Accuracy & PWA Install Sprint completed  
**Incremental Spend**: AED 0  

---

## 1. Completed Work

### Milestones 1–3: Foundation, Core Learning Loop & Branding
- Zero-budget React 19 + TypeScript + Vite 8 + Vanilla CSS + IndexedDB + PWA (`vite-plugin-pwa`) architecture.
- Dual course directions (**English → Malaysian Malay** & **Malay → English**), non-punitive mastery (zero hearts), local-first IndexedDB persistence with JSON export/import, SM-2 spaced-repetition review (`/review`), personal My Vocabulary (`/vocabulary`), and Settings (`/settings`).

### Founder Feedback, Mobile-First & Gamification Sprints (2026-12-16)
- **Preserved Navigation & Identity**: Retained primary navigation (`Learn`, `Review`, `Vocabulary`, `Settings`), **LearnMalayLah** brand, existing **Rimau** mascot artwork, Malaysian green/gold palette, light/dark themes, and full IndexedDB progress compatibility.
- **Mascot, Logo & PWA Asset Performance**: Header logo `1,992 B` (inlined, 0-request first paint), mascot `8.8 KB` / `18.1 KB`, PWA icons reduced >85%, eager high-priority above-the-fold loading (zero CLS).
- **Gamification, Rimau 15-State Animation & Seamless Zero-Scroll Mobile Lesson Experience**:
  - 15-state GPU-accelerated Rimau animations (`RimauMascot.tsx`), duplicate-safe consecutive answer combos (`src/engine/combo.ts`), 13 original procedural Web Audio SFX (`src/engine/soundEffects.ts`) yielding to educational speech, centralized Vibration API haptics (`src/engine/haptics.ts`), single-viewport zero-scroll lesson layout, temporary non-blocking celebration overlays (`LessonOverlayEffects.tsx`), Lesson Celebration Summary (`LessonCelebrationSummary.tsx`), Settings Sound/Motion preferences, and lazy dev-only `/#/lab`.

### Milestone 4 & Adventure Roadmap Sprints (2026-12-16 – 2026-12-17)
- **Malaysian Adventure Roadmap & Travel Passport (`src/engine/progression.ts`, `DashboardPage.tsx`, `PassportStamp.tsx`)**: Dynamic continuous winding SVG trail supporting units of any lesson count, distinct rounded-square **Grammar (`G`)** book nodes alongside circular lesson nodes, independent per-unit sequential unlocking with route-level lock guards, vibrant color-coded Travel Passport stamps (`v1→v2` non-destructive migration), and GPU artwork manifests (`docs/ILLUSTRATION_MANIFEST.json`, `docs/ROADMAP_ILLUSTRATION_MANIFEST.json`).
- **Simplified Learner UX, Personal Vocabulary & Offline Downloads (`OnboardingPage.tsx`, `ReferencePage.tsx`, `offlineAssets.ts`, `backup.ts`)**: 3-step onboarding with returning-learner bypass, Settings-only language switching, lesson-unlocked My Vocabulary, uniform `44–52px` touch targets, versioned JSON backup/merge, and complete HTTP `200` offline course asset downloader into Workbox's Range-enabled audio cache.

### Educational Quality, Microlearning, Grammar, Audio Accuracy & PWA Install Sprint (2026-12-18)
- **Focused Microlearning & 6 Dedicated Interactive Grammar Lessons (`en-ms-unit1-micro.ts`, `ms-en-unit1-grammar.ts`, `GrammarIntroPanel.tsx`, `progression.ts`)**:
  - Expanded curriculum to **38 playable lessons (`20 EN→MS` + `18 MS→EN`)**, **`244` validated exercises**, and **`125` vocabulary items** (`reviewStatus: 'REVIEW_REQUIRED'`, zero Indonesian comparisons).
  - Split overloaded Unit 1 introductions into focused 2–3 word micro-lessons with 10 active-recall exercises each (recognition → listening → sentence building → typed recall → contextual application).
  - Added **6 dedicated Grammar lessons** (`3 EN→MS`: *Mahu vs. Nak*, *Kita vs. Kami* pronoun rule with Rimau/Sara/Amir visual scenarios, *Malay Word Order* progressive ladder `Kunci` → `Kunci rumah` → `Kunci rumah saya` → `Ini kunci rumah saya`; `3 MS→EN`: *Kata Ganti Nama & "We"*, *Susunan Kata Bahasa Inggeris*, *Permintaan Sopan*) with visual teaching guides BEFORE assessment and backward-compatible `LEGACY_LESSON_SPLIT_MAP` progression migration.
- **Spaced Mistake Reintroduction & Zero Answer Leaks (`LessonPage.tsx`, `VocabIllustration.tsx`, `validate.mjs`)**:
  - Reintroduces missed exercises 3 questions ahead (capped at 1 retry — zero infinite loops, zero duplicate micro-XP, zero combo inflation).
  - Eliminated all answer-leaking placeholders (`e.g. ...` / `Contoh: ...`), hidden pre-submission `RegisterBadge` & `opt.hint` annotations until after checking, added `autoCorrect="off" spellCheck={false}` on graded inputs, hid target-answer SVG `aria-label` via `decorative`, and enforced permanent placeholder-leak checks in `scripts/curriculum/validate.mjs`.
- **Lesson Intro Viewport & Non-Overlapping Dock Fix (`LessonPage.tsx`, `LessonPage.css`)**:
  - Converted `.lesson-shell` to true `height: 100dvh` flex column with scrollable `.lesson-stage` and non-fixed `.lesson-action-dock` (`position: relative; flex-shrink: 0`), giving `173.24px` of verified clearance above `Begin Lesson` at `390×844` so `Learn More` is always visible and tappable without holding overscroll.
- **Automated Spoken-Content Audio Audit, Exact Single-Word Regeneration & Dev Audio Review Lab (`scripts/audio/audit-accuracy.mjs`, `AudioReviewPage.tsx`, `offlineAssets.ts`)**:
  - Transcribed all static MP3s via batched free-tier `gemini-3.5-flash-lite`, caught `ms-my-selamat-petang.mp3` speaking `"Selamat petang, apa khabar?"` and Unit 1/Grammar vocabulary rows linked to longer sentences, regenerated/added **12 exact Kore & Aoede clips** (`ms-my-selamat-petang` trimmed to `1.32s`, plus exact `Kita`, `Kami`, `Mahu`, `Nak`, `Saya`, `Jom!`, `Apa khabar?`, `Water`, `We are`, `My house key`, `This is my house key.`), verified **`147/147` (`100%`)** automated verbatim matches (`0` mismatches, `0` suspicious — triage evidence only; all `147` remain `PENDING_HUMAN_REVIEW`), bumped offline cache to `learnmalaylah-audio-v3` (`2026-12-18-v2`), and added lazy dev-only `/#/audio-review` (excluded from main nav & PWA precache).
- **PWA "Download App" Installation Guide (`src/engine/pwaInstall.ts`, `InstallAppModal.tsx`)**:
  - Added prominent **Download App** button on Landing, Onboarding Screen 1, and Settings → Offline Learning (hidden automatically in installed standalone PWA mode), with native `beforeinstallprompt` support on Android/Desktop and a clear 6-step visual iOS Safari **Share → Add to Home Screen** guide distinguishing app installation from offline lesson downloads.

---

## 2. Verification Summary (2026-12-18)

| Check | Result |
| :--- | :--- |
| `npm run curriculum:validate` | Pass — **38 playable lessons** (`20 EN→MS`, `18 MS→EN`), **`244` exercises**, **`125` vocabulary items**, `39` illustrations (`37` used), `0` errors (including permanent zero-placeholder-leak check) |
| `npm run audio:validate -- --check-dist` | Pass — **`147/147` (`100.0%`)** unique clips (`83 ms-MY` Kore, `64 en-US` Aoede), **`125/125` (`100%`)** vocab, **`214/214` (`100%`)** spoken exercises, **`36/36` (`100%`)** listening, `0` corrupt, `0` silent, `1,621.0 KB` total, all `147` present in `dist/audio/` |
| `npm run audio:audit-accuracy` | Pass — **`147/147`** clips audited with `gemini-3.5-flash-lite` verbatim transcription (`147` automated matches, `0` mismatches, `0` suspicious; supporting triage evidence only — all `147` tracked as `PENDING_HUMAN_REVIEW` in `/#/audio-review`) |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (**10 test files, 51/51 Vitest tests passed** — including dedicated Grammar lessons, legacy split/grammar migration, zero answer-leak verification, spaced mistake reintroduction, PWA Download App modal/standalone detection, offline HTTP 200 downloader, and backup merge) |
| `npm run build` | Pass (`1.31s`, `index.css` `12.46 kB` gzip, `index.js` `236.36 kB` gzip, lazy `AudioReviewPage` `9.63 kB` gzip excluded from precache, `12` PWA precache entries / `922.09 KiB` + Range-enabled `learnmalaylah-audio-v3`) |
| Remote Production Browser QA (`320×568`, `375×812`, `390×844`, `430×932`, `1280×800` on `vite preview`) | Pass — verified Landing **Download App** modal, 3-step onboarding, Unit 1 roadmap with `G` Grammar nodes (`0` overflow across all 5 widths), Lesson 1 Intro (`Learn More` cleared `173.24px` above dock, expands cleanly without holding overscroll), Exercise `1/10` with zero pre-submission hints/badges, Grammar lessons `en-ms-u1-g2` (*Kita vs. Kami*) & `en-ms-u1-g3` (*Malay Word Order* 4-step ladder), Audio Review Lab (`/#/audio-review`, `147` clips, search/filter + `44px` Listen/Slow controls), Desktop `1280×800` Dark Mode, and `0` JS console errors |
| Physical iPhone / Android Hardware Verification | **Not yet verified on physical iOS/Android hardware** — real-device testing required after Cloudflare deployment for physical Safari Add to Home Screen flow, audio playback quality, airplane-mode offline PWA persistence, and haptics |

---

## 3. Next Steps

1. **Physical Phone Verification (iPhone & Android)**: Test `Download App` → iOS Safari **Add to Home Screen**, Lesson Intro scrolling (`Learn More`), new Grammar lessons (*Kita vs. Kami*, *Malay Word Order*), exact single-word audio playback, Offline Download (`learnmalaylah-audio-v3`) → Airplane Mode, and haptics on real devices.
2. **Human Audio & Native Malaysian Educator Review**: Spot-check and sign off recordings in `/#/audio-review` (exportable JSON review decisions) and work through `docs/CURRICULUM_REVIEW_QUEUE.md` (`38` lessons, `125` vocabulary items) to transition `reviewStatus` to `NATIVE_REVIEWED`.
3. **Optional Unit 2–3 Single-Word Audio Expansion**: Use `npm run audio:sync` on future free-tier quota windows if desired to add standalone bare-word clips for remaining Unit 2–3 compound vocabulary rows (currently transparently labeled with `Audio: "…"` in Lesson Intro).
4. **Optional Colab NVIDIA GPU Artwork Upgrade**: Second agent (`feature/ai-speech-experiments`) can consume `docs/ILLUSTRATION_MANIFEST.json` and `docs/ROADMAP_ILLUSTRATION_MANIFEST.json`.




