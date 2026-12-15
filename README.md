# LearnMalayLah

> **Formal Malay when you need it. Natural Malaysian Malay when you live it.**

**LearnMalayLah** is a modern, playful, mobile-first Progressive Web App (PWA) for learning authentic **Malaysian Malay (*Bahasa Melayu*)** — built with **zero incremental budget (AED 0)**, local-first IndexedDB persistence, dual course directions (**English → Malay** and **Malay → English**), and clear **Standard ↔ Conversational** register guidance.

Meet **Rimau**, our original Malayan tiger guide, helping expats, international students, travelers, foreign partners, and Malaysian learners navigate real-life conversations without textbook stiffness or Indonesian mix-ups.

---

## Key Features (Implemented)

- **Dual Course Directions**:
  - **English → Malaysian Malay** (*Minggu Pertama di Malaysia* — 2 playable introductory lessons + visible Unit 1 roadmap)
  - **Malaysian Malay → English** (*Asas Bahasa Inggeris Harian* — 2 playable introductory lessons guided in natural Malaysian Malay)
- **Register Intelligence**: Every lesson teaches **Standard Malaysian Malay (DBP reference)** alongside **Natural Everyday Conversational Malay**, with cultural micro-notes, *"do not overgeneralize"* cautions, and Malaysian-vs-Indonesian contrast callouts.
- **6 Interactive Exercise Types**: Multiple choice, word-bank sentence construction, typed translation (with accepted alternative & conversational variants), word matching, fill-in-the-blank, and listening comprehension (with text transcripts and provisional browser TTS preview).
- **Supportive, Non-Punitive Gamification**: XP, optional daily streaks, daily learning goals (5/10/15 min), mastery percentage, and unlockable achievements — **no punitive hearts** that block learning.
- **Spaced-Repetition Review & Register Reference**: SM-2-inspired review queue automatically populated from completed lessons, plus a searchable/filterable Phrasebook & Formal ↔ Conversational reference.
- **Local-First Guest Mode (IndexedDB)**: Zero sign-up required, zero PII collected, automatic persistence across reloads, plus JSON Backup Export/Import and Reset in Settings.
- **Accessible Light & Dark Themes + Installable PWA**: Malaysian jungle green, warm gold, cream, charcoal, and restrained hibiscus palette engineered for WCAG AA contrast and offline resilience.

---

## Tech Stack (AED 0 Zero-Budget Architecture)

- **Frontend**: React 19, TypeScript, Vite, React Router
- **Styling**: Modular Vanilla CSS with semantic design tokens (light/dark themes)
- **Local Persistence**: Native IndexedDB (`src/storage/db.ts`) with `localStorage` fallback
- **PWA**: `vite-plugin-pwa` (Web App Manifest + Workbox offline precaching)
- **Testing**: Vitest, React Testing Library, jsdom, ESLint, strict TypeScript

---

## Quick Start

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Run quality checks
npm run lint
npm run typecheck
npm run test

# Build production PWA bundle
npm run build
```

No `.env` file or API keys are required to run or build LearnMalayLah. See `.env.example` for future Milestone 5 optional sync placeholders.

---

## Project Documentation

Persistent documentation allows any human contributor or AI assistant to resume work directly from the repository:

- [`AGENTS.md`](AGENTS.md) — Cross-provider AI agent guardrails and quality rules
- [`GEMINI.md`](GEMINI.md) — Antigravity / Gemini session startup guide
- [`docs/PRODUCT.md`](docs/PRODUCT.md) — Product vision, Deep Research synthesis, target personas, validation & monetization strategy
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System architecture, IndexedDB schema, PWA, security & migration policy
- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — Malaysian palette, typography, Rimau mascot & accessibility standards
- [`docs/CURRICULUM.md`](docs/CURRICULUM.md) — Data-driven curriculum schema, DBP reference & native review workflow
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — 8-milestone progressive roadmap & future funding disclosures
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Architecture Decision Records (ADRs)
- [`docs/TESTING.md`](docs/TESTING.md) — Automated and browser QA coverage
- [`docs/STATUS.md`](docs/STATUS.md) — Live milestone checkpoint, test results & next steps

---

## Content & Brand Transparency

- **Provisional Curriculum**: All initial AI-drafted Malaysian Malay exercises carry `reviewStatus: 'REVIEW_REQUIRED'` until reviewed by qualified native Malaysian speakers/educators.
- **Provisional Audio**: Listening previews use browser `speechSynthesis` (`ms-MY` / `en-US`) when available and are explicitly labeled as provisional device previews pending native Malaysian recordings.
- **Brand Clearance**: Official domain, social handle, and MyIPO/WIPO trademark clearance should be completed before paid branding or commercial launch.
