# LearnMalayLah — Project Status Checkpoint

**Last Updated**: 2026-12-17  
**Current Phase**: Milestones 1–4 + Malaysian Adventure Roadmap & Travel Passport + Complete Vocabulary & Sentence Audio Sprint (`100%` coverage) completed  
**Incremental Spend**: AED 0  

---

## 1. Completed Work

### Milestones 1–3: Foundation, Core Learning Loop & Branding
- Zero-budget React 19 + TypeScript + Vite 8 + Vanilla CSS + IndexedDB + PWA (`vite-plugin-pwa`) architecture.
- Dual course directions (**English → Malaysian Malay** & **Malay → English**), non-punitive mastery (zero hearts), local-first IndexedDB persistence with JSON export/import, SM-2 spaced-repetition review (`/review`), searchable Phrasebook (`/reference`), and Settings (`/settings`).

### Founder Feedback, Mobile-First & Gamification Sprints (2026-12-16)
- **Preserved Navigation & Identity**: Retained exact primary navigation (`Learn`, `Review`, `Reference`, `Settings`), **LearnMalayLah** brand, existing **Rimau** mascot artwork, Malaysian green/gold palette, light/dark themes, dual course switcher, and full IndexedDB progress compatibility.
- **Mascot, Logo & PWA Asset Performance**: Header logo `1,992 B` (inlined, 0-request first paint), mascot `8.8 KB` / `18.1 KB`, PWA icons reduced >85%, eager high-priority above-the-fold loading (zero CLS).
- **Gamification, Rimau 15-State Animation & Seamless Zero-Scroll Mobile Lesson Experience**:
  - 15-state GPU-accelerated Rimau animations (`RimauMascot.tsx`), duplicate-safe consecutive answer combos (`src/engine/combo.ts`), 13 original procedural Web Audio SFX (`src/engine/soundEffects.ts`) yielding to educational speech, centralized Vibration API haptics (`src/engine/haptics.ts`), single-viewport zero-scroll lesson layout (`deltaY = 0`), temporary non-blocking celebration overlays (`LessonOverlayEffects.tsx`), Lesson Celebration Summary (`LessonCelebrationSummary.tsx`), Settings Sound/Motion preferences, and lazy dev-only `/#/lab`.

### Milestone 4: 30-Lesson Bilingual Curriculum & Visual Learning Sprint (2026-12-16)
- **30 Playable Bilingual Lessons (`15 EN→MS` + `15 MS→EN`)**: `157` validated exercises across **10 compact single-viewport types**, `117` vocabulary items (`reviewStatus: 'REVIEW_REQUIRED'`, zero Indonesian comparisons, tracked in `docs/CURRICULUM_REVIEW_QUEUE.md`), personalized mistake prioritization in `/review`, `39` lightweight vector illustrations (`docs/ILLUSTRATION_MANIFEST.json`).

### Malaysian Adventure Roadmap & Sequential Progression Sprint + Visual Refinement (2026-12-16)
- **Independent Per-Unit Sequential Progression (`src/engine/progression.ts`, `LessonPage.tsx`)**: Lesson 1 of every published unit is unlocked by default; Lessons 2–5 inside each unit require completing the immediately preceding lesson in that unit; direct URL route guards enforce prerequisites; completed lessons remain replayable; `en-to-ms` and `ms-to-en` remain strictly independent; primary CTA highlights the most recently studied unit.
- **Continuous Connected Winding Adventure Path & Colorful Travel Passport**: Unified high-contrast continuous SVG winding trail (`592px` per unit), inter-unit destination bridges, trail-side Malaysian scenery, vibrant color-coded Travel Passport stamps (`v1→v2` non-destructive IndexedDB migration, duplicate-proof `+50 XP` unit mastery rewards), and GPU artwork manifest (`docs/ROADMAP_ILLUSTRATION_MANIFEST.json`).

### Complete Vocabulary & Sentence Audio Sprint (2026-12-17)
- **100% Static Pronunciation Audio Coverage (`137 / 137` MP3s, AED 0)**:
  - Generated all `68` missing recordings (`58 ms-MY Kore` + `10 en-US Aoede`) and added the missing audio reference on `en-ms-u1-l4-ex2`, achieving **`117/117` (`100%`) vocabulary**, **`132/132` (`100%`) spoken exercises**, and **`23/23` (`100%`) listening/audio-to-picture exercises** (`1,570.0 KB` total across `137` `24 kHz` `48 kbps` EBU R128 `-16 LUFS` normalized MP3s; `0` corrupt, `0` silent).
- **iOS Safari / Android Chrome / Installed PWA Playback Fixes**:
  - Removed `.mp3` from Workbox precache (`vite.config.ts`) and moved `/audio/*.mp3` to Range-enabled `CacheFirst` runtime caching (`learnmalaylah-audio-v2`, `rangeRequests: true`) so iOS Safari receives HTTP `206 Partial Content` responses while cutting PWA precache from `1632.93 KiB` to `818.63 KiB`.
  - Upgraded `src/engine/speech.ts` with a single shared `playsinline` `HTMLAudioElement` (`defaultPlaybackRate` + `playbackRate` for sticky `0.72×` slow speed) + gesture-unlocked **Web Audio API (`AudioContext.decodeAudioData`) MP3 fallback** with in-memory `AudioBuffer` caching and zero-overlap cancellation.
  - Added Lesson Intro **Preview Key Phrases** (`Listen` + `Slow`) and always-visible feedback bar `Slow` controls in `src/pages/LessonPage.tsx`.
- **Automated Audio Validator (`npm run audio:validate`)**: Created `scripts/audio/validate.mjs` checking refs, `ffprobe` MP3 decode integrity, `ffmpeg volumedetect` non-silence, 100% vocab/sentence/listening coverage, and `dist/audio/` build assets.

### Simplified Learning Experience & Offline Readiness Sprint (2026-12-17)
- **3-Screen Onboarding & Simplified Landing (`OnboardingPage.tsx`, `LandingPage.tsx`, `db.ts`)**: Clean single-CTA hero with Rimau + expandable secondary preview; Welcome → Language Choice → Optional Daily Goal onboarding with automatic bypass and migration for existing learners with saved progress.
- **Settings-Only Language Switching (`DashboardPage.tsx`, `ReferencePage.tsx`, `LessonPage.tsx`, `SettingsPage.tsx`)**: Removed constant course-direction switchers from Dashboard & Vocabulary and redundant course badges from Lesson Intro; localized primary nav (`Learn`/`Belajar`, `Review`/`Ulang Kaji`, `Vocabulary`/`Kosa Kata`, `Settings`/`Tetapan`).
- **Personal "My Vocabulary" (`src/engine/vocabulary.ts`, `ReferencePage.tsx`)**: Renamed `Reference` to `Vocabulary` (`/vocabulary` + `/reference` locked-safe); unlocks words strictly on lesson completion (abandoned lessons unlock nothing, replays deduplicate, independent per course), shows friendly Rimau empty state, and expands Standard/Everyday/Example/Tip/Illustration on tap.
- **Simplified Lesson Intro, 6-Category Settings & Standardized Touch Controls (`global.css`, `ToggleSwitch.tsx`, `AudioButton.tsx`, `LessonPage.tsx`, `SettingsPage.tsx`)**: Larger `44–52px` button baseline, equal-sized Normal + Slow audio buttons, uniform accessible `ToggleSwitch` controls, expandable `Learn More` tips in Lesson Intro, and clean 6-section Settings (`Learning`, `Audio & Feedback`, `Appearance`, `Offline Learning`, `Progress & Data`, `About`).
- **Complete Offline Course Downloads (`src/engine/offlineAssets.ts`)**: One-tap download of all `137` complete HTTP `200` MP3 clips into Workbox's Range-enabled `learnmalaylah-audio-v2` cache + core assets (`~1.53 MB` audio + app shell), resume support, real storage usage, honest browser eviction notice, and progress-preserving removal.
- **Versioned Progress Backup & Duplicate-Proof Merge (`src/storage/backup.ts`, `AppStateContext.tsx`)**: Versioned JSON export (`learnmalaylah-progress-backup` v1, zero secrets), strict validation, import preview, and explicit **Merge** (duplicate-proof XP & passport stamps) or confirmed **Replace** (legacy v1/v2 compatible).

---

## 2. Verification Summary (2026-12-17)

| Check | Result |
| :--- | :--- |
| `npm run curriculum:validate` | Pass — 30 playable lessons (`15 EN→MS`, `15 MS→EN`), `157` exercises, `117` vocabulary items, `39` illustrations (`37` used), `0` errors |
| `npm run audio:validate` | Pass — **`137/137` (`100.0%`)** unique clips, **`117/117` (`100%`)** vocab, **`132/132` (`100%`)** exercises, **`23/23` (`100%`)** listening, `0` corrupt, `0` silent, `1,570.0 KB`, all `137` present in `dist/audio/` |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (9 test files, **46/46** Vitest tests passed — including 3-step onboarding, returning-user migration, Settings-only language switching, My Vocabulary unlocking & deduplication, versioned backup export/import/merge, and HTTP 200 offline downloader + progress-safe removal) |
| `npm run build` | Pass (`1.83s`, `index.css` `12.34 kB` gzip, `index.js` `219.79 kB` gzip, `12` PWA precache entries / `835.44 KiB` + Range-enabled `learnmalaylah-audio-v2` offline audio cache) |
| Remote Production Browser QA (`320×568`, `390×844`, `430×932`, `1280×800` on `vite preview`) | Pass — verified simplified Landing (`Get Started` CTA, no bulky hero switcher), 3-step Onboarding (`Malaysian Malay` / `English`, daily goals), switcher-free Dashboard + `Vocabulary` bottom nav, My Vocabulary empty state (`0/67`) → Lesson 1 completion (7/7, +60 XP) → unlocked words (`6/67`) + tap-to-expand details, 6-section Settings with uniform `56×44px` ToggleSwitches & `44–48px` buttons, Light & Dark themes, and `0` JS errors across normal navigation. Applied post-QA polish for 320px button wrapping & Lesson Intro `104px` dock clearance. *(Note: remote headless browser sandbox proxy returned `403` to Service Worker background audio fetches during bulk Offline Download; `curl` directly against `vite preview` verified `HTTP 200` + `HTTP 206` Range responses on all `137` MP3s, and `downloadCourseForOffline` is covered by automated unit tests.)* |
| Physical Phone Audio, Offline PWA & Haptics | **Not yet verified on physical iOS/Android hardware** (browser emulation only — verify on real iPhone/Android after Cloudflare deployment) |

---

## 3. Next Steps

1. **Physical Phone Verification (iPhone & Android)**: Test onboarding, My Vocabulary unlocking, Offline Download → Airplane Mode lesson playback, JSON backup export/import, and haptics on real devices.
2. **Native Malaysian Educator Curriculum & Pronunciation Review**: Work through `docs/CURRICULUM_REVIEW_QUEUE.md` (`30` lessons, `117` vocabulary items, `77` `ms-MY` clips) to transition `reviewStatus` to `NATIVE_REVIEWED`.
3. **Future Optional Accounts & Cloud Sync**: Blueprint documented in `docs/ARCHITECTURE.md` (guest local-first remains default; no auth/billing enabled now).
4. **Optional Colab NVIDIA GPU Artwork Upgrade**: Second agent can consume `docs/ILLUSTRATION_MANIFEST.json` and `docs/ROADMAP_ILLUSTRATION_MANIFEST.json`.



