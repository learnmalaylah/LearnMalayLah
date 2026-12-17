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

---

## 2. Verification Summary (2026-12-17)

| Check | Result |
| :--- | :--- |
| `npm run curriculum:validate` | Pass — 30 playable lessons (`15 EN→MS`, `15 MS→EN`), `157` exercises, `117` vocabulary items, `39` illustrations (`37` used), `0` errors |
| `npm run audio:validate` | Pass — **`137/137` (`100.0%`)** unique clips, **`117/117` (`100%`)** vocab, **`132/132` (`100%`)** exercises, **`23/23` (`100%`)** listening, `0` corrupt, `0` silent, `1,570.0 KB`, all `137` present in `dist/audio/` |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (8 test files, **41/41** Vitest tests passed — including strict 100% static `Kore`/`Aoede` manifest coverage across all 30 lessons and non-overlapping normal/slow speech tests) |
| `npm run build` | Pass (`1.65s`, `index.css` `11.72 kB` gzip, `index.js` `215.38 kB` gzip, `12` PWA precache entries / `818.63 KiB`; MP3s served via Range-enabled `learnmalaylah-audio-v2` runtime cache) |
| Remote Mobile Browser Production QA (`390×844` on `vite preview`) | Pass — verified Settings `135/135` active clips, HTTP `200`/`206` MP3 responses, Reference `Roti canai` Listen/Slow playback, Lesson Intro Preview Key Phrases, compact feedback bar `Hear` + `Slow` buttons across both `EN→MS` (`en-ms-u2-l6`) and `MS→EN` (`ms-en-u3-l11`), `0px` horizontal overflow, and `0` JS console errors |
| Physical Phone Audio & Haptics | **Not yet verified on physical iOS/Android hardware** (browser emulation & HTTP 206 Range verification only — follow mobile testing checklist after deployment/refresh) |

---

## 3. Next Steps

1. **Physical Phone Audio & Haptics Verification**: Test spoken `Kore`/`Aoede` normal & slow playback, offline PWA caching, and haptics on a real iPhone (Safari + Add to Home Screen) and Android phone (Chrome + installed PWA).
2. **Native Malaysian Educator Curriculum & Pronunciation Review**: Work through `docs/CURRICULUM_REVIEW_QUEUE.md` (`30` lessons, `117` vocabulary items, and `77` `ms-MY` audio clips — especially colloquial short forms like `nak`, `tak`, `dah`, `jom`) to transition `reviewStatus` from `REVIEW_REQUIRED` to `NATIVE_REVIEWED`.
3. **Commercial Audio Licensing Upgrade Before EEA/UK/CH Launch**: Before commercial launch in EEA, UK, or Switzerland, migrate free-tier Gemini audio to Gemini Paid Tier (covered by Google AI Pro credits), Microsoft Azure Speech (`YasminNeural`), or studio Malaysian native-speaker recordings.
4. **Optional Colab NVIDIA GPU Artwork Upgrade**: Second agent can consume `docs/ILLUSTRATION_MANIFEST.json` and `docs/ROADMAP_ILLUSTRATION_MANIFEST.json` to bulk-generate optimized WebP illustrations and scenery artwork.


