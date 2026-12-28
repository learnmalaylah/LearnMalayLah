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
| Audio Preview | Browser `speechSynthesis` (`ms-MY` / `en-US`) | AED 0 temporary accessibility preview; explicitly labeled provisional; graceful text fallback |
| Testing | Vitest + React Testing Library + jsdom | Fast unit & UI flow tests |
| Hosting (Target) | Cloudflare Pages (or Netlify Free) | Commercial-friendly free static hosting (avoid Vercel Hobby for commercial use) |

## 3. System Data Flow

```text
Versioned Curriculum Modules (src/curriculum/courses/*.ts)
                │
                ▼
      Pure Learning & SRS Engine (src/engine/*)
      - Answer normalization & accepted variants
      - Mastery scoring & SM-2-inspired intervals
      - Streak & achievement evaluators
                │
                ▼
     React / TypeScript PWA UI (src/pages/*, src/components/*)
                │
                ▼
   Local-First Persistence (src/storage/db.ts -> IndexedDB)
   - Guest profile, preferences, lesson progress, review queue
   - JSON export/import backup & full reset
                │
                ▼  (Milestone 5 — Future Optional Sync)
   Supabase / Postgres + Row-Level Security (behind feature flag)
                │
                ▼  (Milestone 6+ — Post-Revenue Only)
   Metered Server Proxy for AI / Speech APIs (never client-side keys)
```

## 4. IndexedDB Schema (`learnmalaylah-db`, Version 1)

Object store `app_state` (key-value store with versioned schema envelope `schemaVersion: 1`):

- `profile`: Learner onboarding goal, experience level, active course direction (`en-to-ms` | `ms-to-en`), daily goal minutes (`5 | 10 | 15`), theme (`system | light | dark`), audio preview enabled/speed, onboarding completion flag.
- `progress`:
  - `xp`: Total XP earned
  - `streak`: `{ current, longest, lastActiveDate }` (ISO date `YYYY-MM-DD`, local timezone)
  - `dailyMinutes`: `{ [YYYY-MM-DD]: number }`
  - `lessons`: `{ [lessonId]: { lessonId, courseId, status, bestScore, lastScore, attempts, completedAt, masteredAt } }`
  - `reviewItems`: `{ [vocabId]: { itemId, courseId, lessonId, ease, intervalDays, repetitions, dueAt, lastResult, lastReviewedAt } }`
  - `achievements`: `string[]` (unlocked achievement IDs)

### Backup, Export & Migration Policy

- Learners can export their complete guest state as a portable JSON file (`learnmalaylah-backup-YYYY-MM-DD.json`) and restore it on another device from **Settings**.
- Any future schema update increments `schemaVersion` and runs a pure, unit-tested migration function on load before returning state.
- Future Milestone 5 database migrations (Supabase SQL) will live in `supabase/migrations/` with explicit Row-Level Security (RLS) policies and export/delete user workflows.

## 5. Security & Privacy Baseline (Deliverable 29)

- **Zero PII collected in Guest Mode**: No legal name, email, DOB, precise location, contacts, or microphone audio stored or transmitted.
- **No client-side secrets**: Zero API keys in client bundles.
- **Input validation**: JSON import validates structure and rejects malformed or oversized payloads safely.
- **Future Account Gate**: Before enabling Supabase Auth/Sync or paid features, add strict RLS policies, server-side authorization, CSP headers, rate limiting, and formal privacy/PDPA review.

## 6. Experimental Online Speaking Architecture (`feature/ai-speech-experiments`)

- **Isolated Edge Proxy (`workers/speaking-api/`)**: Separate Cloudflare Worker using a native `[ai]` Workers AI binding (`@cf/openai/whisper-large-v3-turbo`) and SQLite-backed Durable Object (`QuotaGuardDO`) for concurrency-safe daily quota enforcement (10 attempts/user/day, 10 s max recording, 20% daily Neuron reserve, 2 s rate limit, 15 s duplicate-audio dedup, emergency kill switch `EMERGENCY_DISABLE`).
- **Authentication**: Verifies Firebase ID tokens (`RS256`) using Web Crypto against Google's JWK endpoint with zero external dependencies.
- **PWA Service Worker Privacy**: `vite.config.ts` registers a `NetworkOnly` Workbox rule for `/transcribe`, `/quota`, and `/asr/` endpoints, and the Worker returns `Cache-Control: no-store, private`, ensuring authenticated speech requests and transcripts are never cached.
- **Mobile Recording Pipeline (`src/ai/speech/audio.ts`)**: `startCompressedRecording` targets 24 kbps Opus (`audio/webm;codecs=opus` / `audio/ogg;codecs=opus`, measured 15.2 KB per 5 s in Chrome) with AAC/MP4 fallback for iOS Safari, caps at 10 s, detects empty/silent audio before upload, releases mic tracks immediately, and loads zero WASM/ONNX assets in online mode.
- **Reusable Lesson Component (`src/components/SpeakingExerciseCard.tsx`)**: Ready for future gated lesson integration (`listen-repeat`, `read-aloud`, `speak-word`, `complete-phrase`), always optional with typed and skip fallbacks; not yet enabled in `LessonPage.tsx`.
