# LearnMalayLah — Project Status Checkpoint

**Last Updated**: 2026-12-16  
**Current Phase**: Milestones 1–4 + Malaysian Adventure Roadmap, Sequential Progression & Travel Passport completed  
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
- **30 Playable Bilingual Lessons (`15 EN→MS` + `15 MS→EN`)**: `157` validated exercises across **10 compact single-viewport types**, `117` vocabulary items (`reviewStatus: 'REVIEW_REQUIRED'`, zero Indonesian comparisons, tracked in `docs/CURRICULUM_REVIEW_QUEUE.md`), personalized mistake prioritization in `/review`, `39` lightweight vector illustrations (`docs/ILLUSTRATION_MANIFEST.json`), and `69/137` active free-tier Kore/Aoede MP3 clips (`0` corrupt, non-robotic pending-audio policy).

### Malaysian Adventure Roadmap & Sequential Progression Sprint + Visual Refinement (2026-12-16)
- **Independent Per-Unit Sequential Progression (`src/engine/progression.ts`, `LessonPage.tsx`)**:
  - Lesson 1 of **every published unit** (`en-ms-u1-l1`, `en-ms-u2-l6`, `en-ms-u3-l11`, and `ms-en-u1-l1`, `ms-en-u2-l6`, `ms-en-u3-l11`) is unlocked by default so learners can freely explore any destination unit; Lessons 2–5 inside each unit remain locked until the immediately preceding stop in that same unit is completed (no perfect score required); completed lessons remain replayable; abandoned lessons never unlock future stops; `en-to-ms` and `ms-to-en` remain strictly independent; direct URL route guards enforce per-unit prerequisites (`?devUnlock=1` in `DEV` only); primary continuation highlights the most recently studied unit (`lastStudiedUnitByCourse`).
- **Continuous Connected Winding Adventure Path & Malaysian Scenery (`DashboardPage.tsx`, `DashboardPage.css`, `RoadmapScenery.tsx`)**:
  - Replaced disconnected connectors with a unified high-contrast continuous SVG winding trail (`592px` coordinate canvas per unit, layered road casing + vibrant completed unit gradients + bright dashed uncompleted centerlines visible in both Light & Dark modes), alternating left/right circular stops with non-overlapping offset label cards, decorative trail-side Malaysian scenery props (palms, kampung house, signposts, pasar malam lanterns, teh tarik counter, LRT station), and inter-unit Malaysian destination transition bridges (`Next Destination: Makan & Jalan-Jalan`, `Kehidupan di Malaysia`), plus 6 future regional destinations (Penang, Melaka, Langkawi, Cameron Highlands, Sabah, Sarawak).
- **Colorful Malaysian Travel Passport & Unit Mastery Rewards (`PassportStamp.tsx`, `roadmapWorlds.ts`, `LessonCelebrationSummary.tsx`, `storage/db.ts`)**:
  - Distinct destination color palettes shared consistently across headers, trails, and stamps: **Unit 1 — KL Arrival Gate** (emerald green & golden yellow), **Unit 2 — Mamak & Pasar Malam** (warm orange, hibiscus red & amber), **Unit 3 — Malaysian Local** (tropical blue, teal & green).
  - Locked stamps retain recognizable destination colors with a corner lock badge; earned stamps display full vibrant colors, decorative golden rim + completion date, and stamp-press animation (`+50 XP` duplicate-proof first-time unit reward celebrating unit mastery & passport stamps).
  - Non-destructive IndexedDB `v1 → v2` migration (`schemaVersion: 2`) preserving all guest progress and backfilling earned stamps.
- **GPU Artwork Coordination**: Exported structured [`docs/ROADMAP_ILLUSTRATION_MANIFEST.json`](./ROADMAP_ILLUSTRATION_MANIFEST.json) covering active unit banners, passport stamps, and 6 future regional worlds with dimensions, light/dark requirements, and file-size caps while keeping inline SVG fallbacks.

---

## 2. Verification Summary (2026-12-16)

| Check | Result |
| :--- | :--- |
| `npm run curriculum:validate` | Pass — 30 playable lessons (`15 EN→MS`, `15 MS→EN`), `157` exercises, `117` vocabulary items, `39` illustrations (`37` used), `0` errors |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (8 test files, **39/39** Vitest tests passed — including Lesson 1 open in every published unit, Lessons 2–5 route guards, independent per-unit & bilingual progression, most-recently-studied unit focus, continuous SVG trail/bridge rendering, duplicate-proof passport rewards, and `v1→v2` migration) |
| `npm run build` | Pass (`1.22s`, `index.css` `11.72 kB` gzip, `index.js` `213.14 kB` gzip, `81` PWA precache entries / `1632.93 KiB`; `FeedbackLabPage`, `VoiceAuditionPage`, `audioInlineBundle` excluded from precache) |
| Remote Browser QA (`320×568`, `375×812`, `390×844`, `430×932`, `1280×800`) | Pass — `0px` horizontal overflow across all 5 viewports, `0` JS runtime errors; verified Unit 1/2/3 Lesson 1 open by default, Lessons 2–5 locked with route guard (`en-ms-u2-l7` → `en-ms-u2-l6`), 3 continuous SVG trails + 2 inter-unit bridges + 9 trail scenery props + colorful Travel Passport stamps in both Light & Dark modes |
| Physical Phone Haptics | **Not yet tested on physical hardware** (browser emulation only — Vibration API feature-detected & guarded) |

---

## 3. Next Steps

1. **Resume Free-Tier Audio Sync After Daily Quota Refresh**: Run `npm run audio:sync -- --provider=gemini` to automatically synthesize the remaining `68` clips (`58 ms-MY Kore` + `10 en-US Aoede`) at AED 0 without regenerating any of the `69` completed clips.
2. **Native Malaysian Educator Curriculum Review**: Work through `docs/CURRICULUM_REVIEW_QUEUE.md` (`30` lessons, `117` vocabulary items) to transition `reviewStatus` from `REVIEW_REQUIRED` to `NATIVE_REVIEWED`.
3. **Optional Colab NVIDIA GPU Artwork Upgrade**: Second agent can consume `docs/ILLUSTRATION_MANIFEST.json` and `docs/ROADMAP_ILLUSTRATION_MANIFEST.json` to bulk-generate optimized WebP illustrations and scenery artwork.
4. **Physical Phone Verification**: Test real-device haptics and installed PWA offline feel on iOS Safari and Android Chrome.

