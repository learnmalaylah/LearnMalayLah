# LearnMalayLah — Technical Architecture

## 1. Architecture Principles

1. **Zero-Budget & Portable (AED 0)**: Runs as a 100% static client-side PWA deployable to Cloudflare Pages (first choice) or Netlify Free with zero backend operating cost during validation.
2. **Local-First Guest Mode**: All learner state (onboarding profile, lesson progress, mastery scores, XP, streaks, achievements, and spaced-repetition review items) is stored locally in **IndexedDB** (with automatic `localStorage` fallback if IndexedDB is unavailable in restricted contexts).
3. **Clean Decoupling**:
   - **Curriculum data** (`src/curriculum/`) is version-controlled TypeScript/JSON data strictly separated from UI rendering.
   - **Learning & SRS engine** (`src/engine/`) holds pure, unit-tested functions for answer normalization, variant matching, mastery calculation, streak evaluation, and SM-2-inspired spaced repetition.
   - **Persistence layer** (`src/storage/`) isolates IndexedDB behind a clean repository interface so optional cloud sync (Supabase/Postgres) can be layered on in Milestone 5 without rewriting UI components.
4. **Cloud-First & Lightweight**: Minimal dependencies, Vanilla CSS design tokens, fast Vite builds, no Docker, no heavy client runtimes, no paid APIs.

## 2. Technology Stack

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| UI Framework | React 19 + TypeScript + Vite | Recommended by Deep Research Deliverable 21; fast, typed, portable |
| Routing | `react-router-dom` | Clean SPA routing for Landing, Onboarding, Learn, Lesson Player, Review, Reference, Settings |
| Styling | Vanilla CSS + Design Tokens | Maximum visual precision, light/dark themes, zero CSS framework churn |
| Icons | `lucide-react` | Tree-shakable, accessible SVG icons |
| Local Storage | Native IndexedDB (`src/storage/db.ts`) | Zero external DB overhead, structured stores, JSON export/import & reset |
| PWA / Offline | `vite-plugin-pwa` (Workbox) | Installable web app manifest + precached offline app shell & static curriculum |
| Audio Engine | Static Kore (`ms-MY`) & Aoede (`en-US`) MP3s + ranked browser fallback + procedural Web Audio SFX | Pre-generated 24 kHz 48 kbps mono MP3s cached offline via Workbox (`CacheFirst`), lazy inline fallback for `blob:` previews, and zero-dependency synthesized SFX that yield to spoken pronunciation |
| Haptics | Centralized `src/engine/haptics.ts` (`navigator.vibrate` + native bridge hook) | Feature-detected tactile feedback with graceful no-op on unsupported browsers/iOS Safari and drop-in future native mobile provider support |
| Testing | Vitest + React Testing Library + jsdom | Fast unit & UI flow tests |
| Hosting (Target) | Cloudflare Pages (or Netlify Free) | Commercial-friendly free static hosting (avoid Vercel Hobby for commercial use) |

## 3. System Data Flow

```text
Versioned Curriculum Modules (src/curriculum/courses/*.ts)
                │
                ▼
      Pure Learning & SRS Engine (src/engine/*)
      - Answer normalization & accepted variants
      - Duplicate-safe in-lesson combo state & milestones
      - Mastery scoring & SM-2-inspired intervals
      - Streak & achievement evaluators
      - Procedural Web Audio SFX & Haptics services
                │
                ▼
     React / TypeScript PWA UI (src/pages/*, src/components/*)
     - 15-state GPU-accelerated RimauMascot & CelebrationParticles
                │
                ▼
   Local-First Persistence (src/storage/db.ts -> IndexedDB)
   - Guest profile, sound/motion preferences, lesson progress, best combo, review queue
   - JSON export/import backup & full reset
                │
                ▼  (Milestone 5 — Future Optional Sync)
   Supabase / Postgres + Row-Level Security (behind feature flag)
                │
                ▼  (Milestone 6+ — Post-Revenue Only)
   Metered Server Proxy for AI / Speech APIs (never client-side keys)
```

## 4. IndexedDB Schema (`learnmalaylah-db`, Version 2)

Object store `app_state` (key-value store, upgraded non-destructively from `DB_VERSION = 1` / `schemaVersion: 1` → `DB_VERSION = 2` / `schemaVersion: 2` in `src/storage/db.ts`):

- **Non-destructive `v1 → v2` migration (`validateGuestState`)**:
  - Accepts both `schemaVersion: 1` and `schemaVersion: 2` payloads (including older exported JSON backups!).
  - Preserves 100% of existing `xp`, `streak`, `dailyMinutes`, `lessons`, `reviewItems`, `achievements`, `totalReviewsCompleted`, and `bestAnswerCombo`.
  - Automatically backfills `completedUnits` and `passportStamps` for any unit whose playable lessons were already completed under `v1`, without wiping progress or double-awarding XP.
- **Fields**:
  - `profile`: Learner onboarding goal, experience level, active course direction (`en-to-ms` | `ms-to-en`), daily goal minutes (`5 | 10 | 15`), theme (`system | light | dark`), lesson audio enabled/speed, `streakEnabled`, `sfxEnabled`, `sfxVolume` (`0..1`), `hapticsEnabled`, `mascotAnimationsEnabled`, `celebrationsEnabled`, `reducedMotion` (`system | on | off`), onboarding completion flag.
  - `progress`:
    - `xp`: Total XP earned
    - `streak`: `{ current, longest, lastActiveDate }` (ISO date `YYYY-MM-DD`, local timezone — strictly independent of in-lesson answer combos)
    - `dailyMinutes`: `{ [YYYY-MM-DD]: number }`
    - `lessons`: `{ [lessonId]: { lessonId, courseId, status, bestScore, lastScore, attempts, completedAt, masteredAt } }`
    - `reviewItems`: `{ [vocabId]: { itemId, courseId, lessonId, ease, intervalDays, repetitions, dueAt, lastResult, lastReviewedAt } }`
    - `achievements`: `string[]` (unlocked achievement IDs)
    - `totalReviewsCompleted`: Total spaced-repetition reviews completed
    - `bestAnswerCombo`: Highest consecutive graded answer combo achieved in a lesson
    - `completedUnits`: `string[]` (unit IDs whose first-time `+50 XP` completion bonus & celebration have been granted — prevents duplicate unit rewards on replay)
    - `passportStamps`: `{ [unitId]: { stampId, unitId, courseId, unitOrder, earnedAt, bonusXpAwarded } }` (Malaysian Travel Passport destination stamps)
    - `unlockedOverrides?`: `{ [courseId]?: string[] }` (optional extensible hook for a future placement test to unlock specific stops early)

### Progression & Completion Criterion (`src/engine/progression.ts`)

- Finishing all exercises in a lesson marks its status as `'completed'` (`< 80%`) or `'mastered'` (`>= 80%`). Perfect scores are **not** required to unlock the next lesson or next unit.
- Abandoned or skipped lessons never write completion records and never unlock future stops.
- Enforcement occurs at both the **Adventure Roadmap UI** (`DashboardPage.tsx`) and the **Lesson route guard** (`LessonPage.tsx`), with developer-only `?devUnlock=1` access in `DEV` mode only.

### Backup, Export & Migration Policy

- Learners can export their complete guest state as a portable JSON file (`learnmalaylah-backup-YYYY-MM-DD.json`) and restore it on another device from **Settings** (both v1 and v2 JSON backups import cleanly).
- Future Milestone 5 database migrations (Supabase SQL) will live in `supabase/migrations/` with explicit Row-Level Security (RLS) policies and export/delete user workflows.

## 5. Security & Privacy Baseline (Deliverable 29)

- **Zero PII collected in Guest Mode**: No legal name, email, DOB, precise location, contacts, or microphone audio stored or transmitted.
- **No client-side secrets**: Zero API keys in client bundles.
- **Input validation**: JSON import validates structure and rejects malformed or oversized payloads safely.
- **Future Account Gate**: Before enabling Supabase Auth/Sync or paid features, add strict RLS policies, server-side authorization, CSP headers, rate limiting, and formal privacy/PDPA review.
