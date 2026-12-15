# LearnMalayLah — Project Status Checkpoint

**Last Updated**: 2026-12-15  
**Current Phase**: Milestones 1, 2, and 3 completed; Milestone 4 core review & reference foundation implemented  
**Incremental Spend**: AED 0  

---

## 1. Completed Work

### Milestone 1: Foundation
- Read and synthesized the attached 36-page Deep Research Blueprint (`JomMalay: Startup Feasibility, Market Validation, Product Strategy and Development Blueprint`).
- Established zero-budget React 19 + TypeScript + Vite 8 + Vanilla CSS + IndexedDB + PWA (`vite-plugin-pwa`) architecture.
- Created persistent documentation suite: `README.md`, `AGENTS.md`, `GEMINI.md`, `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/CURRICULUM.md`, `docs/ROADMAP.md`, `docs/DECISIONS.md`, `docs/TESTING.md`, `docs/STATUS.md`, and `.env.example`.

### Milestone 2: Functional Learning Experience
- **Landing Page (`/`)**: Communicates the *"Formal Malay when you need it. Natural Malaysian Malay when you live it."* USP with an interactive Standard ↔ Everyday Malaysian Register Switcher preview and direct CTAs for both course directions.
- **Guest Onboarding (`/onboarding`)**: 3-step preference flow (motivation & course direction, experience level, daily learning goal) saving directly to IndexedDB.
- **Learning Dashboard (`/learn`)**: Single dominant **Continue Learning** action, instant `English → Malay` / `Malay → English` course switcher, mastery/XP/streak/daily-goal summary, structured unit path, and upcoming roadmap preview.
- **Data-Driven Lesson Player (`/lesson/:courseId/:lessonId`)**:
  - Supports **6 interactive exercise types**: multiple choice, listening (with transcript toggle & provisional device TTS preview), word matching, word-bank sentence builder, fill-in-the-blank, and typed translation with accepted natural/conversational variants.
  - **4 complete playable lessons** (2 in `English → Malaysian Malay`, 2 in `Malay → English`) with explicit Standard ↔ Conversational register cards, cultural micro-notes, *"do not overgeneralize"* cautions, and Malaysian-vs-Indonesian contrast callouts.
  - Non-punitive mastery flow (zero hearts; missed items gently re-queue for retry with explicit explanations).
- **Local-First Guest Persistence (`src/storage/db.ts`)**: Automatic IndexedDB storage with `localStorage` fallback, JSON backup export/import, and confirmed reset in `/settings`.

### Milestone 3: Branding & Supportive Gamification
- Generated original Malayan tiger mascot (**Rimau**) artwork (`src/assets/rimau-mascot.jpg`) and resized PWA icons (`192×192`, `512×512`, `180×180` Apple touch icon).
- Implemented Malaysian palette (`#0F6B4F` jungle green, `#F4B942` warm gold, `#FFF9EC` cream, `#1F2937` charcoal, `#C83E4D` restrained hibiscus) with full Light and Dark modes and WCAG AA contrast discipline.
- Implemented XP, optional daily streak (toggleable in Settings), daily goal tracking, mastery percentage, and 5 unlockable achievements.

### Milestone 4 Foundation (Implemented Early)
- **Spaced-Repetition Review Queue (`/review`)**: SM-2-inspired scheduler (`src/engine/srs.ts`) automatically enrolling vocabulary from completed lessons with `Again / Hard / Good / Easy` recall ratings.
- **Phrasebook & Register Reference (`/reference`)**: Searchable, register-filterable reference across both course directions with side-by-side Standard vs Conversational forms and Malaysian-vs-Indonesian notes.

---

## 2. Verification Summary (Verified on 2026-12-15)

| Check | Result |
| :--- | :--- |
| `npm run typecheck` | Pass (0 TypeScript errors) |
| `npm run lint` | Pass (0 ESLint errors, 0 warnings) |
| `npm run test` | Pass (4 test files, 14/14 Vitest tests passed) |
| `npm run build` | Pass (Vite production bundle + Workbox PWA service worker `dist/sw.js` & `dist/manifest.webmanifest` generated cleanly) |
| Live Browser QA (Desktop 1280×800 & Mobile 390×844) | Pass — Fixed remote preview binding (`0.0.0.0:5173` + `allowedHosts: true`), removed render-blocking external Google Fonts links for instant offline/proxy render, added `AppErrorBoundary`, and verified Landing Page, Register Switcher, Dashboard, EN→MS & MS→EN Lessons, IndexedDB reload persistence, Review Queue, Reference, Settings, zero horizontal overflow, zero failed HTTP requests, and zero console errors |

---

## 3. Known Limitations & Pending Decisions

1. **Provisional Curriculum Content (`REVIEW_REQUIRED`)**: All 4 initial playable lessons are AI-drafted and explicitly marked `REVIEW_REQUIRED` in code and UI until reviewed by qualified native Malaysian speakers/educators.
2. **Provisional Browser Audio Preview**: Listening exercises currently use browser `speechSynthesis` (`ms-MY` / `en-US`) with visible transcripts. Real native Malaysian audio recordings are planned for Milestone 6.
3. **Brand & Trademark Clearance**: Official domain, social handle, SSM, and MyIPO/WIPO trademark checks for **LearnMalayLah** remain uncompleted and should be done before spending money or launching commercially.
4. **Deferred Features (By Design / Zero-Budget Gate)**:
   - Optional Supabase accounts & cloud sync (Milestone 5 — deferred until retention validation).
   - Live AI conversation partner & phoneme pronunciation scoring (Milestone 6 — requires future funding / server-proxied quotas).
   - Social leaderboards & friends (Milestone 7 — deferred until core retention is proven).

---

## 4. Immediate Next Steps

1. Expand Unit 1 (`English → Malay` and `Malay → English`) to 10–15 lessons covering Food/Mamak ordering, Numbers & Prices, Directions & Transport, Family, Social Etiquette, and Help/Emergencies (Milestone 4).
2. Recruit 3–5 native Malaysian speakers/educators for bounded review of the Unit 1 curriculum and transition verified lessons from `REVIEW_REQUIRED` to `NATIVE_REVIEWED`.
3. Share the prototype with 20–50 target learners (expats, international students, foreign partners in Malaysia) to validate Day-7 return and register-switching value before building accounts or monetization.
