# LearnMalayLah — Architecture & Product Decision Log (ADRs)

## ADR-001: React + TypeScript + Vite Static PWA
- **Date**: 2026-12-15
- **Status**: Accepted
- **Context**: Founder budget is AED 0, MacBook has overheating issues (cloud-first dev), and Deep Research Deliverable 21 recommends React + TypeScript + Vite + PWA over native apps (which require US\$99/yr Apple + US\$25 Google fees).
- **Decision**: Build a static, installable React 19 + TypeScript + Vite PWA with `vite-plugin-pwa`, targeting Cloudflare Pages for future zero-cost commercial hosting.
- **Consequences**: Fast builds, zero hosting bills during validation, works on mobile and desktop without store review.

## ADR-002: Vanilla CSS Design System with CSS Custom Properties
- **Date**: 2026-12-15
- **Status**: Accepted
- **Context**: Need bespoke Malaysian visual identity, light/dark themes, strict WCAG contrast control, and minimal dependency churn.
- **Decision**: Use modular Vanilla CSS with semantic design tokens (`src/styles/tokens.css`, `src/styles/global.css`) instead of Tailwind CSS.
- **Consequences**: Zero framework lock-in, instant CSS hot-reload, transparent contrast management, and easy maintainability by any future AI agent.

## ADR-003: Local-First IndexedDB Persistence with JSON Export/Import
- **Date**: 2026-12-15
- **Status**: Accepted
- **Context**: Both founder requirements and Deep Research Deliverable 22/29 recommend guest mode with zero PII collection and zero backend cost initially.
- **Decision**: Implement a typed native IndexedDB wrapper (`src/storage/db.ts`) with automatic `localStorage` fallback and JSON backup/restore. Abstract persistence so Supabase Auth/Sync can be added in Milestone 5 without refactoring UI components.
- **Consequences**: Instant offline-capable progress persistence, complete user data portability, and zero privacy/compliance exposure during early validation.

## ADR-004: Remove Punitive Hearts; Prioritize Mastery & Supportive Gamification
- **Date**: 2026-12-15
- **Status**: Accepted
- **Context**: Deep Research Deliverable 1 & 19 warn that hearts locking learners out after mistakes punish experimentation and reduce learning utility.
- **Decision**: Implement XP, optional daily streaks, daily learning goals, mastery percentages, and gentle achievements — while allowing unlimited retries and instant corrective explanations with zero heart lockouts.
- **Consequences**: Encourages active recall and experimentation, especially when learning formal vs conversational register nuances.

## ADR-005: Honest Provisional Device TTS for Listening Exercises
- **Date**: 2026-12-15
- **Status**: Accepted
- **Context**: Cloud TTS APIs introduce billing risk (violating AED 0) and copyrighted audio cannot be copied. However, listening comprehension is a key requirement.
- **Decision**: Use browser Web Speech API (`speechSynthesis`) targeting `ms-MY` / `en-US` with a slower-speed toggle, always paired with visible transcripts/captions and an explicit *"Device audio preview (provisional)"* notice. Graceful fallback when a browser lacks speech voices.
- **Consequences**: Provides immediate AED 0 listening practice without ever misrepresenting browser TTS as native studio audio or paid AI voice.

## ADR-006: Provisional `REVIEW_REQUIRED` Flag on All AI-Drafted Curriculum
- **Date**: 2026-12-15
- **Status**: Accepted
- **Context**: Founder instructions and Deep Research Deliverable 18 emphasize that AI-generated Malay can accidentally mix Indonesian forms or miss register nuances.
- **Decision**: Tag every curriculum lesson and exercise with `reviewStatus: 'REVIEW_REQUIRED'` and display a subtle transparency notice until reviewed by qualified native Malaysian speakers.
- **Consequences**: High trust with early Malaysian testers and a clean workflow for tracking native verification.

## ADR-007: Brand Name & Legal Clearance Disclosure
- **Date**: 2026-12-15
- **Status**: Noted / Pending Founder Action
- **Context**: The founder confirmed **LearnMalayLah** as the product name (replacing the earlier research working name *JomMalay*).
- **Decision**: Use **LearnMalayLah** consistently throughout code, UI, and docs while explicitly documenting that domain, social handle, and MyIPO/WIPO trademark clearance must be completed before spending money or launching commercially.
