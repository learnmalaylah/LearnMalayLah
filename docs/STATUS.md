# LearnMalayLah — Project Status Checkpoint

**Last Updated**: 2026-12-16  
**Current Phase**: Milestones 1–4 — 30-Lesson Bilingual Curriculum, Visual Vocabulary System, Gamification & Seamless Mobile Experience completed  
**Incremental Spend**: AED 0  

---

## 1. Completed Work

### Milestones 1–3: Foundation, Core Learning Loop & Branding
- Zero-budget React 19 + TypeScript + Vite 8 + Vanilla CSS + IndexedDB + PWA (`vite-plugin-pwa`) architecture.
- Dual course directions (**English → Malaysian Malay** & **Malay → English**), non-punitive mastery (zero hearts), local-first IndexedDB persistence with JSON export/import, SM-2 spaced-repetition review (`/review`), searchable Phrasebook (`/reference`), and Settings (`/settings`).

### Founder Feedback & Mobile-First Quality Sprint (2026-12-16)
- **Preserved Navigation & Identity**: Retained exact primary navigation (`Learn`, `Review`, `Reference`, `Settings`), **LearnMalayLah** brand, existing **Rimau** mascot artwork, Malaysian green/gold palette, light/dark themes, dual course switcher, and full IndexedDB progress compatibility.
- **Simplified Mobile-First Dashboard (`/learn`)**: Compact combined progress strip, focused Continue CTA, slim review nudge, visual vertical stepping-stone path, collapsible achievements drawer, and internal disclosures cleanly placed in Settings.
- **Mascot, Logo & PWA Asset Performance**: Header logo `1,992 B` (inlined, 0-request first paint), mascot `8.8 KB` / `18.1 KB`, PWA icons reduced >85%, eager high-priority above-the-fold loading (zero CLS).
- **Gamification, Rimau 15-State Animation & Seamless Zero-Scroll Mobile Lesson Experience**:
  - 15-state GPU-accelerated Rimau animations (`RimauMascot.tsx`), duplicate-safe consecutive answer combos (`src/engine/combo.ts`), 13 original procedural Web Audio SFX (`src/engine/soundEffects.ts`) yielding to educational speech, centralized Vibration API haptics (`src/engine/haptics.ts`), single-viewport zero-scroll lesson layout (`deltaY = 0`), temporary non-blocking celebration overlays (`LessonOverlayEffects.tsx`), Lesson Celebration Summary (`LessonCelebrationSummary.tsx`), Settings Sound/Motion preferences, and lazy dev-only `/#/lab`.

### Milestone 4: 30-Lesson Curriculum Expansion & Visual Learning Sprint (2026-12-16)
- **30 Playable Bilingual Lessons (`15 EN→MS` + `15 MS→EN`) across 3 Collapsible Units per Course**:
  - Tailored independently per course direction (zero mechanical reversals, zero Indonesian comparisons, authentic DBP + everyday Malaysian Malay `nak`/`tak`/`dah`/`jom`), covering all 15 beginner topics from Greetings & Politeness through Mamak Ordering, Prices/Ringgit, Directions, Transport, Family, Time/Routines, Everyday Conversations, and Unit Mastery Challenge.
  - **`157` validated exercises** across **10 compact single-viewport types** (original 6 + new `picture-choice`, `audio-to-picture`, `dialogue-choice`, `vocab-recall`), **`117` unique vocabulary items**, all marked `reviewStatus: 'REVIEW_REQUIRED'` and cataloged in `docs/CURRICULUM_REVIEW_QUEUE.md`.
  - **Personalized Mistake Review**: Completing a lesson with mistakes (`scorePercent < 100`) automatically brings that lesson's vocabulary due immediately in `/review`.
- **Reusable Visual Vocabulary Illustration System (`src/curriculum/illustrations.ts`, `VocabIllustration.tsx`)**:
  - **`39` original Malaysian-palette vector SVG illustrations** across 8 categories (`food-drinks`, `animals`, `household`, `transportation`, `clothing`, `family`, `numbers-money`, `activities`), `37` directly referenced across lessons & illustrated Phrasebook — zero extra image network requests or precache bloat.
  - Machine-readable Colab NVIDIA GPU bulk-generation manifest exported at `docs/ILLUSTRATION_MANIFEST.json` + coordination guide `docs/ASSETS_AND_ILLUSTRATIONS.md` (safe from parallel `feature/ai-speech-experiments` branch).
- **Automated Free-Tier Audio Sync & Non-Robotic Pending Policy**:
  - Preserved all `36` original clips and synthesized **`33` additional free-tier `Aoede` MP3 clips** at **AED 0** (`69/137` unique clips active: `19/77 ms-MY Kore` + `50/60 en-US Aoede`, `67/135` lesson/vocab clips + `2/2` landing clips, `829.2 KB` total, `0` corrupt files via `ffprobe`).
  - Hardened `scripts/audio/sync.mjs` partial-progress saving so interrupted free-tier quota runs preserve all existing cached clips cleanly; remaining `68` clips (`58 ms-MY`, `10 en-US`) resume automatically on next free-tier refresh via `npm run audio:sync`.
  - Unsynced clips **never silently fall back to robotic browser TTS** — learners see `"Kore/Aoede audio queued (free-tier batch) — read transcript above."`
- **Curriculum Validation Tooling (`scripts/curriculum/validate.mjs`, `npm run curriculum:validate`)**:
  - Enforces exact 15+15 sequential lessons, unique IDs, all 10 exercise types, answer-key & variant evaluator pass, valid illustration IDs, disk MP3 verification, and zero Indonesian comparisons.

---

## 2. Verification Summary (2026-12-16)

| Check | Result |
| :--- | :--- |
| `npm run curriculum:validate` | Pass — 30 playable lessons (`15 EN→MS`, `15 MS→EN`), `157` exercises, `117` vocabulary items, `39` illustrations (`37` used), `0` errors |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (7 test files, 32/32 Vitest tests passed) |
| `npm run build` | Pass (`984ms`, `index.css` `10.08 kB` gzip, `index.js` `200.48 kB` gzip, `81` PWA precache entries / `1578.24 KiB`; `FeedbackLabPage`, `VoiceAuditionPage`, `audioInlineBundle` excluded from precache) |
| `ffprobe` Audio Integrity | Pass (`69/69` MP3 files valid, `0` corrupt, `829.2 KB` total) |
| Remote Browser QA (`320×568`, `390×844`, `1280×800`) | Pass — 3 collapsible Units × 5 lessons in both courses, `verticalScrollDistance = 0` & `deltaY = 0` on new `picture-choice`, `audio-to-picture`, and `dialogue-choice` mobile exercises, live Aoede MP3 playback + honest queued-clip message verified, Light/Dark modes & Reference illustrations clean, 0 horizontal overflow, 0 console errors |
| Physical Phone Haptics | **Not yet tested on physical hardware** (browser emulation only — Vibration API feature-detected & guarded) |

---

## 3. Next Steps

1. **Resume Free-Tier Audio Sync After Daily Quota Refresh**: Run `npm run audio:sync -- --provider=gemini` to automatically synthesize the remaining `68` clips (`58 ms-MY Kore` + `10 en-US Aoede`) at AED 0 without regenerating any of the `69` completed clips.
2. **Native Malaysian Educator Curriculum Review**: Work through `docs/CURRICULUM_REVIEW_QUEUE.md` (`30` lessons, `117` vocabulary items) to transition `reviewStatus` from `REVIEW_REQUIRED` to `NATIVE_REVIEWED`.
3. **Optional Colab NVIDIA GPU Illustration Upgrade**: Second agent can consume `docs/ILLUSTRATION_MANIFEST.json` to bulk-generate 512×512 WebP upgrades into `public/illustrations/` with zero manual renaming.
4. **Physical Phone Verification**: Test real-device haptics and installed PWA offline feel on iOS Safari and Android Chrome.

