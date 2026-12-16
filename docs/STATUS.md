# LearnMalayLah — Project Status Checkpoint

**Last Updated**: 2026-12-16  
**Current Phase**: Milestones 1–3 + Mobile-First UX, Performance, Audio Architecture & Content Polish Sprint completed  
**Incremental Spend**: AED 0  

---

## 1. Completed Work

### Milestones 1–3: Foundation, Core Learning Loop & Branding
- Zero-budget React 19 + TypeScript + Vite 8 + Vanilla CSS + IndexedDB + PWA (`vite-plugin-pwa`) architecture.
- Dual course directions (**English → Malaysian Malay** & **Malay → English**), 4 playable starter lessons, 6 interactive exercise types, non-punitive mastery (zero hearts), local-first IndexedDB persistence with JSON export/import, SM-2 spaced-repetition review (`/review`), searchable Phrasebook (`/reference`), and Settings (`/settings`).

### Founder Feedback & Mobile-First Quality Sprint (2026-12-16)
- **Preserved Navigation & Identity**: Retained exact primary navigation (`Learn`, `Review`, `Reference`, `Settings`), **LearnMalayLah** brand, existing **Rimau** mascot artwork, Malaysian green/gold palette, light/dark themes, dual course switcher, and full IndexedDB progress compatibility.
- **Simplified Mobile-First Dashboard (`/learn`)**:
  - Replaced 4 large metric tiles with a single compact progress strip (streak, XP, mastery %, daily goal bar).
  - Simplified the hero to one focused **Continue Lesson** primary CTA with compact Rimau.
  - Replaced redundant review cards/buttons with a single slim review nudge when cards are due.
  - Built a visual, vertical stepping-stone learning path with clear completion indicators and shortened beginner-friendly lesson titles.
  - Tucked Achievements into a clean collapsible drawer below the path and moved internal curriculum/audio review status into **Settings → Curriculum & Audio Status**.
- **Mobile-First Polish Across All Views**:
  - Safe-area-aware (`viewport-fit=cover`) mobile bottom tab bar (`Learn`, `Review` with compact badge, `Reference`, `Settings`) and compact top bar.
  - Distraction-free lesson player with sticky thumb-reachable bottom action dock and keyboard-safe translation input scrolling.
  - Fixed mobile Landing Page header horizontal overflow (verified clean down to 320px & 390px).
  - Switched routing to `HashRouter` + direct fallback rendering so cloud preview proxies and static hosting never hit blank subpath screens.
- **Mascot, Logo & PWA Asset Performance**:
  - Header logo (`rimau-logo.webp`): `50,070 B` → **`1,992 B`** (**96.0% smaller**, inlined by Vite for 0-request first paint).
  - Dashboard/Lesson mascot (`rimau-mascot-sm.webp`): `50,070 B` → **`8,760 B`** (**82.5% smaller**).
  - Landing hero mascot (`rimau-mascot-lg.webp`): `50,070 B` → **`18,104 B`** (**63.8% smaller**).
  - Removed duplicate `public/assets/rimau-mascot.jpg` (50 KB) and unused template assets (`hero.png`, `vite.svg`).
  - Optimized PWA icons: `icon-512.png` `371.9 KB` → `33.7 KB` (**90.9% smaller**), `icon-192.png` `57.6 KB` → `8.1 KB` (**86.0% smaller**), `apple-touch-icon.png` `51.0 KB` → `7.4 KB` (**85.5% smaller**).
  - Switched above-the-fold logo & mascot to `loading="eager"` + `fetchPriority="high"` + explicit 1:1 dimensions (zero CLS).
- **Automated Audio Pipeline & Live Neural Voice Integration (`scripts/audio/`, `public/audio/`)**:
  - Built zero-dependency automated CLI (`npm run audio:audit`, `npm run audio:sample`, `npm run audio:sync`) that extracts all spoken phrases from `src/curriculum/courses/*.ts` and `LandingPage.tsx`, deduplicates by `audioId` & normalized text (47 refs → 36 unique clips, 713 chars), tracks SHA-256 content hashes in `scripts/audio/audio-lock.json`, prunes orphaned files, and auto-regenerates `src/curriculum/audioManifest.ts` + lazy `src/curriculum/audioInlineBundle.ts`.
  - Following founder voice approval (**`Kore`** for Malaysian Malay `ms-MY`, **`Aoede`** for English `en-US`), generated and `ffprobe`-verified all **36/36 unique curriculum MP3 clips** (`19 ms-MY` + `17 en-US`, `390.3 KB` total, `0` corrupt files) at **AED 0** on the free tier, wired across Landing, Lessons, Review, Reference, and Settings (`34/34` lesson & vocabulary clips + 2 landing demo clips = `36/36`), enforced by automated tests.
- **Gamification, Rimau 15-State Animation & Satisfying Learning Experience Sprint (2026-12-16)**:
  - **Expressive Answer Feedback (`LessonPage.tsx`)**: Green highlight transition, animated checkmark pop, floating `+XP` pill, authentic Malaysian praise (`Bagus!`, `Hebat!`, `Terbaik!`, `Pandai!`, `Syabas!`, `Jom teruskan!`) with beginner English context, and gentle non-punitive incorrect feedback (`Tak apa! Cuba lagi.`) with standard answer, explanation, and encouraging Rimau.
  - **In-Lesson Consecutive Answer Combos (`src/engine/combo.ts`)**: Strictly separate from daily streaks, duplicate-submission-proof, configurable milestones (`3`, `5`, `10`, `15`, `20`), compact top-bar flame/tiger indicator, non-blocking milestone banners, and particle bursts.
  - **15-State Rimau Character Animation System (`RimauMascot.tsx`, `RimauMascot.css`)**: GPU-accelerated (`transform`/`opacity`) states preserving Rimau's existing WebP artwork (`idle`, `blinking`, `waving`, `thinking`, `correct`, `incorrect`, `thumbs-up`, `jumping`, `cheering`, `combo`, `perfect`, `streak`, `achievement`, `welcome-back`, `loading`), paused automatically when hidden or under reduced motion.
  - **Redesigned Lesson Celebration Summary (`LessonCelebrationSummary.tsx`)**: Distinct tiers for Standard, Perfect Lesson (100%), New Personal Best Combo, Unit Completed, Daily Goal Reached, and New Achievements, with animated Rimau victory pose, capped GPU confetti/stars, animated XP count-up + **Skip** button, real metrics, single-award idempotency guard, and expandable **Review Mistakes** with audio replay.
  - **Original Procedural Web Audio SFX (`src/engine/soundEffects.ts`) & Haptics (`src/engine/haptics.ts`)**: 13 original synthesized Web Audio effects with educational speech priority (yields to Kore/Aoede pronunciation), plus feature-detected Vibration API service with native mobile bridge hook.
  - **Settings Preferences & Dev-Only Animation Lab (`SettingsPage.tsx`, `/#/lab`)**: Persistent Sound Effects On/Off, Volume slider + Test Chime, Vibration toggle with honest browser support readout, Mascot Animations toggle, Celebration Effects toggle, and Reduced Motion (`System` / `On` / `Off`), plus lazy-loaded dev-only Animation & Feedback Lab at `/#/lab` (excluded from primary nav & PWA precache).
- **Seamless Zero-Scroll Mobile Lesson Refinement (2026-12-16)**:
  - **Single-Viewport Exercise Layout (`LessonPage.tsx`, `LessonPage.css`)**: Reduced post-answer exercise form height from **`892px` → `393px`** with **`0px` layout shift** across all 4 options when feedback appears; verified clean fit without horizontal overflow across **`320×568`**, **`375×812`**, **`390×844`**, and **`430×932`** viewports and all 6 exercise types (`multiple-choice`, `listening`, `word-match`, `sentence-builder`, `fill-blank`, `translation`).
  - **Temporary Non-Blocking Celebration Overlays (`LessonOverlayEffects.tsx`, `celebrationConfig.ts`)**: Configurable auto-dismissing overlays (`440ms` checkmark pop, `820ms` floating `+XP`, `1000ms` 3× combo, `1200ms` 5× combo, `1500ms` 10× combo, `1900ms` major milestones, `1150ms` temporary Rimau companion peek) rendered with `pointer-events: none` and anti-stacking single-event replacement so Continue is never blocked.
  - **Compact Anchored Bottom Feedback Sheet**: Replaced oversized permanent in-card feedback with a compact bottom sheet (`Hear` audio + expandable `More`/`Less` details & Slow audio on correct answers; persistent correction + explanation until learner taps `Continue` on incorrect answers).

---

## 2. Verification Summary (2026-12-16)

| Check | Result |
| :--- | :--- |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (7 test files, 30/30 Vitest tests passed — including configurable overlay timings, persistent error correction, combo/duplicate protection, 13 SFX + speech priority, haptics, legacy state hydration, Settings persistence, reduced motion, and 100% Kore/Aoede audio coverage) |
| `npm run build` | Pass (48 precache entries including all 36 static MP3s; lazy `FeedbackLabPage`, `VoiceAuditionPage`, and `audioInlineBundle` excluded from precache) |
| Remote Browser QA — `320×568`, `375×812`, `390×844`, `430×932`, Desktop `1280×800`, all 6 exercise types, `/#/lab` | Pass — `deltaY: 0px` post-answer option stability, overlays auto-dismiss cleanly while error corrections persist, 0 horizontal clipping, 0 console errors |

---

## 3. Next Steps

1. **Founder Review of Mobile Experience & Animation Lab**: Test the interactive Mobile Preview (`/#/phone`) and Animation & Feedback Lab (`/#/lab`) and confirm pacing, sounds, and animations feel great.
2. **Native Curriculum Review**: Review the 4 starter lessons with qualified native Malaysian educators to transition `reviewStatus` from `REVIEW_REQUIRED` to `NATIVE_REVIEWED`.
3. **Milestone 4 Curriculum Expansion**: Expand Unit 1 & Unit 2 lessons — and run `npm run audio:sync` after adding lessons so only new/changed clips are synthesized automatically using approved **`Kore` (`ms-MY`)** and **`Aoede` (`en-US`)** voices.
