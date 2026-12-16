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
  - Generated 12 voice audition clips on free-tier Gemini TTS and built `/#/audition` (`VoiceAuditionPage.tsx`) for side-by-side comparison.
  - Following founder voice approval (**`Kore`** for Malaysian Malay `ms-MY`, **`Aoede`** for English `en-US`), generated and `ffprobe`-verified all **36/36 unique curriculum MP3 clips** (`19 ms-MY` + `17 en-US`, `390.3 KB` total, `0` corrupt files) at **AED 0** on the free tier, wired across Landing, Lessons, Review, Reference, and Settings (`18/18` vocabulary clips + all sentence/exercise clips active) with Workbox `CacheFirst` offline caching and automatic lazy inline fallback for `blob:` cloud previews.

---

## 2. Verification Summary (2026-12-16)

| Check | Result |
| :--- | :--- |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (6 test files, 20/20 Vitest tests passed — including automated audio pipeline extraction/dedup/caching/pruning tests) |
| `npm run build` | Pass (48 precache entries, `890.27 KiB` total including all 36 static MP3 clips cached offline; lazy `audioInlineBundle` & `VoiceAuditionPage` excluded from precache) |
| `npm run audio:sync` + `ffprobe` | Pass (36/36 unique MP3 clips cached & verified, `390.3 KB` total, `0` bad clips, `0` orphans) |
| Remote Browser QA — Mobile `390×844` & `320×568`, Desktop `1280×800`, Phone View (`#/phone`), Voice Audition (`#/audition`), Live Static Lesson Audio | Pass — 0 horizontal overflow, crisp inline WebP Rimau logo & mascot, `18/18` Settings static audio coverage confirmed, Play/Slow/Stop verified on Landing, Lesson 1, Reference, and Voice Audition with 0 JS console errors |

---

## 3. Next Steps

1. **Native Curriculum Review**: Review the 4 starter lessons with qualified native Malaysian educators to transition `reviewStatus` from `REVIEW_REQUIRED` to `NATIVE_REVIEWED`.
2. **Milestone 4 Curriculum Expansion**: Expand Unit 1 & Unit 2 lessons — and run `npm run audio:sync` after adding lessons so only new/changed clips are synthesized automatically using approved **`Kore` (`ms-MY`)** and **`Aoede` (`en-US`)** voices.
3. **Optional Future Scaling**: When expanding beyond free-tier daily caps in one batch, either run `npm run audio:sync` incrementally across free-tier windows (AED 0), claim existing **Google AI Pro \$10/month** developer credits, or optionally add Azure AI Speech Free F0 (`ms-MY-YasminNeural`).
