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

## ADR-008: Direct Malaysian Malay Instruction Without Cross-Country Comparisons
- **Date**: 2026-12-16
- **Status**: Accepted (Permanent Curriculum Policy)
- **Context**: Founder review highlighted that beginner-facing comparisons with Indonesian (*Bahasa Indonesia*) distract learners instead of helping them build confidence in Malaysian Malay.
- **Decision**: Teach authentic Malaysian Malay (`ms-MY`, DBP + everyday Malaysian speech) directly across all beginner-facing UI, lessons, vocabulary, feedback, cultural notes, reference entries, and future AI features. Enforce zero Indonesian comparison strings via automated curriculum tests (`src/curriculum/__tests__/curriculum.test.ts`), while preserving strict `ms-MY` linguistic accuracy internally.
- **Consequences**: Cleaner, warmer, practical Malaysian beginner lessons with zero distracting cross-country comparisons.

## ADR-009: Mobile-First Consumer Learning Path & HashRouter Cloud Preview Resilience
- **Date**: 2026-12-16
- **Status**: Accepted
- **Context**: Smartphone users are the primary audience, the initial dashboard felt too administrative (4 separate metric tiles + duplicated review CTAs + internal review badges), and `BrowserRouter` stalled under proxied cloud preview subpaths.
- **Decision**: Adopt a mobile-first single-column learning path on `/learn` with a compact combined progress bar, one dominant Continue CTA, visual connected lesson nodes, collapsible achievements, safe-area-aware bottom navigation (`Learn`, `Review`, `Reference`, `Settings`), thumb-reachable sticky lesson action dock, and `HashRouter` with direct fallback rendering. Move internal curriculum/audio review disclosures into Settings → Curriculum & Audio Status.
- **Consequences**: Native-feeling smartphone experience across 320px–430px viewports and desktop, zero broken subpath refreshes, and preserved IndexedDB guest progress compatibility.

## ADR-010: Static-First Hybrid Audio Engine & Responsive WebP Mascot Pipeline
- **Date**: 2026-12-16
- **Status**: Accepted
- **Context**: The 640×640 JPEG Rimau mascot (50 KB, duplicated in `public/assets/`) loaded lazily above the fold, and default browser `speechSynthesis` sounded robotic when `voiceschanged` was unhandled.
- **Decision**: Ship size-targeted WebP + progressive JPEG fallbacks (`rimau-logo.webp` ~2 KB inlined, `rimau-mascot-sm.webp` ~8.8 KB, `rimau-mascot-lg.webp` ~18 KB) with eager high-priority above-the-fold loading and optimized PWA icons. Upgrade `src/engine/speech.ts` to a static-first hybrid engine keyed by stable `audioId`s with Workbox `CacheFirst` audio caching and ranked natural browser voice fallback (`voiceschanged`-aware). Document voice provider evaluation in `docs/AUDIO_STRATEGY.md` pending founder approval before activating any external TTS account.
- **Consequences**: Instant mascot/logo paint, >85% smaller PWA icons, better fallback voice selection today, and drop-in support for studio/neural static clips with zero billing enabled.

## ADR: On-device ASR via onnxruntime-web (experimental)
npm sherpa-onnx is Node-only, so the Lab uses onnxruntime-web (MIT) with our own fbank/CTC decoder. The model is downloaded opt-in from a pinned Hugging Face revision, hash-checked, cached in Cache API, and never redistributed by us. The Lab stays gated until provenance (docs/AI_PROVENANCE.md) is resolved.

## ADR-015: Cloudflare Workers AI (`@cf/openai/whisper-large-v3-turbo`) as Primary Online Speaking Provider (2026-12-28)
- **Decision**: Adopt Cloudflare Workers AI `@cf/openai/whisper-large-v3-turbo` behind an isolated Cloudflare Worker (`workers/speaking-api/`) with a native `[ai]` binding and SQLite Durable Object (`QuotaGuardDO`) as the primary online speaking path, while preserving offline Tiny-Malaysian-STT-CTC research and keeping Azure Speech Pronunciation Assessment as an optional post-revenue add-on.
- **Rationale**: MIT-licensed model weights, verified zero data retention, 10,000 free Neurons/day (46.63 Neurons/min), zero client WASM/model download (15.2 KB per 5 s Opus upload vs 57.1 MB offline download + ~1.1 GB peak browser RSS), and ~32× lower scaling cost than Azure Speech S0 (\$129.93/mo vs \$4,166.67/mo at 10,000 daily users under proportional billing).
- **Safeguards**: Enforce Firebase JWT auth, 10 attempts/user/day, 10 s cap, 20% daily Neuron reserve, `Cache-Control: no-store, private`, PWA `NetworkOnly` rule, typed-answer fallback on quota exhaustion, and owner kill switch (`EMERGENCY_DISABLE`). Never pass the expected answer in `initial_prompt`.
