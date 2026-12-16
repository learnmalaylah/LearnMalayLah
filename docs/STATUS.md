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
- **Audio Engine & Voice Provider Evaluation**:
  - Added stable `audioId`s across all vocabulary and spoken exercises plus `src/curriculum/audioManifest.ts` and Workbox `CacheFirst` offline audio caching (`learnmalaylah-audio-v1`).
  - Upgraded `src/engine/speech.ts` to static-first playback with `voiceschanged`-aware natural voice ranking (strictly filtering `ms-MY` / `ms` for Malay) and active play/stop/slow controls in `AudioButton`.
  - Documented full provider evaluation (Native Malaysian recordings, Azure Neural `ms-MY-YasminNeural`/`ms-MY-OsmanNeural`, Google Cloud TTS `ms-MY`, open-source licensing audit) in `docs/AUDIO_STRATEGY.md` without enabling billing or external accounts.
- **Permanent Direct Malaysian Malay Policy (Zero Indonesian Comparisons)**:
  - Audited and removed all beginner-facing Indonesian comparisons across landing page, lessons, vocabulary, feedback, cultural notes, review, reference, and docs; rewrote tips to teach authentic Malaysian Malay directly.
  - Codified permanent policy in `AGENTS.md`, `GEMINI.md`, `docs/CURRICULUM.md`, `docs/DECISIONS.md` (ADR-008), and automated Vitest regression test in `src/curriculum/__tests__/curriculum.test.ts`.

---

## 2. Verification Summary (2026-12-16)

| Check | Result |
| :--- | :--- |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run test` | Pass (5 test files, 18/18 Vitest tests passed — including permanent zero-Indonesian policy & voice ranking tests) |
| `npm run build` | Pass (811ms; PWA precache shrunk from 957.23 KiB → 506.64 KiB, -47.1%) |
| Remote Browser QA — Mobile `390×844` & `320×568` | Pass — Landing, Onboarding, Dashboard (EN→MS & MS→EN, Light & Dark), Lesson 1 + Audio/Slow buttons, Review, Reference, Settings (`Curriculum & Audio Status`), 0 horizontal overflow, 0 JS errors |
| Remote Browser QA — Desktop `1280×800` & Mobile Preview Frame | Pass — Horizontal nav (`Learn`, `Review`, `Reference`, `Settings`), simplified dashboard, collapsible achievements, light/dark modes, and interactive `390×844` phone preview wrapper |

---

## 3. Pending Founder Decisions & Next Steps

1. **Audio Clips Decision (`docs/AUDIO_STRATEGY.md`)**: Choose between (A) recording ~25 short Unit 1 clips with native Malaysian speakers (AED 0, zero cloud accounts), (B) approving an Azure AI Speech F0 Free resource (`ms-MY-YasminNeural` / `ms-MY-OsmanNeural`, 500k chars/mo hard-capped, requires Azure account), or (C) a hybrid approach.
2. **Native Curriculum Review**: Review the 4 starter lessons with qualified native Malaysian educators to transition `reviewStatus` from `REVIEW_REQUIRED` to `NATIVE_REVIEWED`.
3. **Milestone 4 Curriculum Expansion**: Once the founder approves the mobile-first UX and audio plan, expand Unit 1 with *Ordering at the Mamak*, *Numbers & Pasar Malam*, *Directions & Transport*, and *Family & Etiquette*.
