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

### Malaysian Adventure Roadmap & Sequential Progression Sprint (2026-12-16)
- **Mandatory Sequential Progression (`src/engine/progression.ts`, `LessonPage.tsx`)**:
  - New learners start with only Unit 1 Lesson 1 unlocked; completing any lesson (no perfect score required) unlocks the next; completing all 5 lessons in a unit unlocks the next unit; completed lessons are always replayable; abandoned lessons never unlock future stops; `en-to-ms` and `ms-to-en` progression stay strictly independent; direct URL bypasses are blocked cleanly at route level with Rimau's prerequisite notice (`?devUnlock=1` in `DEV` only); extensible `unlockedOverrides` hook ready for a future placement test.
- **Stylized Malaysian Adventure Roadmap (`DashboardPage.tsx`, `RoadmapScenery.tsx`, `roadmapWorlds.ts`)**:
  - Replaced rectangular lesson directory with themed vertical Malaysian destination worlds — **Unit 1: Selamat Datang!** (KL skyline, KLIA arrival, kampung house, palms), **Unit 2: Makan & Jalan-Jalan** (mamak stall, pasar malam lanterns, shophouses, street signpost), **Unit 3: Kehidupan di Malaysia** (elevated LRT, family homes, park pavilion) — connected by winding SVG curves, large `68×68 px` circular nodes (Completed/Mastered, pulsing Current with Rimau companion + cultural tip, accessible Locked with inline prerequisite callout), plus a 6-region horizon preview (Penang, Melaka, Langkawi, Cameron Highlands, Sabah, Sarawak).
- **Unit Completion Celebrations & Malaysian Travel Passport (`PassportStamp.tsx`, `LessonCelebrationSummary.tsx`, `storage/db.ts`)**:
  - Non-destructive IndexedDB `v1 → v2` migration (`schemaVersion: 2`) preserving all guest progress and backfilling stamps for already-finished units.
  - First-time unit completion awards **`+50 XP` Unit Bonus** + a unique circular **Malaysian Passport Stamp** (`MY-KUL-01`, `MY-MKM-02`, `MY-LRT-03`) once only (duplicate-proof on replay), previews the newly unlocked Malaysian destination, and integrates a **Malaysian Travel Passport** drawer on `/learn` with zero extra nav tabs.
- **GPU Artwork Coordination**: Exported structured [`docs/ROADMAP_ILLUSTRATION_MANIFEST.json`](./ROADMAP_ILLUSTRATION_MANIFEST.json) covering active unit banners, passport stamps, and 6 future regional worlds with dimensions, light/dark requirements, and file-size caps while keeping inline SVG fallbacks.

---

## 2. Verification Summary (2026-12-16)

| Check | Result |
| :--- | :--- |
| `npm run curriculum:validate` | Pass — 30 playable lessons (`15 EN→MS`, `15 MS→EN`), `157` exercises, `117` vocabulary items, `39` illustrations (`37` used), `0` errors |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (8 test files, **39/39** Vitest tests passed — including first-time unlocking, sequential progression without perfect score, full Unit 1→3 journey, direct URL lock guard, abandoned lesson check, reload persistence, `v1→v2` migration, independent bilingual progress, first-time unit bonus & duplicate-replay protection, and locked accessibility) |
| `npm run build` | Pass (`1.24s`, `index.css` `11.24 kB` gzip, `index.js` `210.51 kB` gzip, `81` PWA precache entries / `1619.58 KiB`; `FeedbackLabPage`, `VoiceAuditionPage`, `audioInlineBundle` excluded from precache) |
| Remote Browser QA (`320×568`, `375×812`, `390×844`, `430×932`, `1280×800`) | Pass — `0px` horizontal overflow at every tested viewport, `0` console errors; live Lesson 1 completion → Lesson 2 unlock + reload persistence + independent `ms-to-en` check + route lock guard + Dark Mode + Unit 1 Passport Stamp celebration & Travel Passport drawer verified |
| Physical Phone Haptics | **Not yet tested on physical hardware** (browser emulation only — Vibration API feature-detected & guarded) |

---

## 3. Next Steps

1. **Resume Free-Tier Audio Sync After Daily Quota Refresh**: Run `npm run audio:sync -- --provider=gemini` to automatically synthesize the remaining `68` clips (`58 ms-MY Kore` + `10 en-US Aoede`) at AED 0 without regenerating any of the `69` completed clips.
2. **Native Malaysian Educator Curriculum Review**: Work through `docs/CURRICULUM_REVIEW_QUEUE.md` (`30` lessons, `117` vocabulary items) to transition `reviewStatus` from `REVIEW_REQUIRED` to `NATIVE_REVIEWED`.
3. **Optional Colab NVIDIA GPU Artwork Upgrade**: Second agent can consume `docs/ILLUSTRATION_MANIFEST.json` and `docs/ROADMAP_ILLUSTRATION_MANIFEST.json` to bulk-generate optimized WebP illustrations and scenery artwork.
4. **Physical Phone Verification**: Test real-device haptics and installed PWA offline feel on iOS Safari and Android Chrome.

