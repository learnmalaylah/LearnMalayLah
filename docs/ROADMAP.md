# LearnMalayLah — Progressive Development Roadmap

This roadmap aligns the founder's 8-milestone vision with the Deep Research Blueprint's validation gates and strict **AED 0** budget discipline.

## Milestone 1: Foundation (Completed)
- Inspect repository and full 36-page Deep Research Blueprint.
- Establish React + TypeScript + Vite + Vanilla CSS + IndexedDB + PWA architecture.
- Create persistent project documentation (`README.md`, `AGENTS.md`, `GEMINI.md`, `docs/*`, `.env.example`).
- Configure linting, TypeScript strict checking, Vitest + Testing Library, and production builds.

## Milestone 2: Functional Learning Experience (Completed)
- Responsive landing page communicating the Formal ↔ Conversational Malaysian Malay USP.
- 3-question interactive onboarding (goal, experience level, course direction & daily goal).
- Learning dashboard with clear **Continue Learning** focus and dual course switching (`EN → MS` and `MS → EN`).
- Data-driven interactive lesson player supporting 6 exercise types (multiple choice, sentence builder, typed translation with accepted variants, word matching, fill-in-the-blank, listening with transcripts).
- Playable introductory lessons in **both** course directions (2 full lessons per direction = 4 playable lessons).
- Persistent local-first guest progress in IndexedDB with JSON export/import and reset.

## Milestone 3: Branding & Supportive Gamification (Completed — Initial Release)
- Original Malayan tiger mascot (**Rimau**) artwork and warm Malaysian jungle-green/gold/cream/hibiscus design system.
- Light and dark mode with accessible contrast and keyboard navigation.
- Non-punitive gamification: XP, optional daily streak, daily goal tracker, mastery percentage, and unlockable gentle achievements (zero punitive hearts).

## Milestone 4: Curriculum Expansion & Spaced Review (In Progress — Core Engine Ready)
- SM-2-inspired spaced-repetition review engine and playable Review Queue implemented.
- Filterable Phrasebook & Formal ↔ Conversational Register Reference implemented.
- **Next**: Expand Unit 1 to 10–15 lessons (Food/Mamak, Numbers/Prices, Transport/Directions, Family, Social Etiquette, Emergencies) and run native Malaysian speaker review on all `REVIEW_REQUIRED` entries.

## Milestone 5: Optional Accounts & Cloud Sync (Future — AED 0 Free Tier Gate)
- *Gate*: Trigger after private beta validation confirms repeat usage (target >=20% Day-7 return).
- Add optional Supabase Auth + Postgres sync behind a feature flag (free tier: up to 50k MAU, 500MB DB).
- Enforce Row-Level Security (RLS), server-side validation, account export/delete, and PDPA/privacy disclosures.

## Milestone 6: Advanced Learning Features (Future — Sustainability Gate)
- Interactive Malaysian real-life stories & dialogues (static JSON — AED 0 feasible).
- Real human native-speaker audio recordings (bounded volunteer/paid contributor agreements, compressed audio assets).
- **Requires Future Funding / Explicit Approval**:
  - Live AI conversation partner (OpenAI/Gemini server-proxied APIs with per-user daily quotas & spend caps).
  - Genuine phoneme-level pronunciation scoring (cloud STT/pronunciation APIs).

## Milestone 7: Social Features (Future — Privacy & Moderation Gate)
- Optional friend challenges and opt-in leaderboards with strict privacy protections and abuse moderation.
- Explicitly deferred until core retention is proven so social mechanics never distract from mastery.

## Milestone 8: Quality, Legal Clearance & Public Launch
- Comprehensive accessibility (WCAG 2.1 AA) and cross-browser mobile PWA audit.
- Domain, social handle, MyIPO trademark clearance, privacy policy, and terms of service.
- Cloudflare Pages deployment + privacy-first Cloudflare Web Analytics.
- *Requires Future Funding*: Custom domain registration, Apple Developer Program (US\$99/yr) / Google Play (US\$25) if native wrappers are ever warranted post-revenue.
