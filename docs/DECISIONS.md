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

## ADR-011: Approved Neural Voices — Gemini TTS (`Kore` ms-MY, `Aoede` en-US) & Resumable Automated Sync
- **Date**: 2026-12-16
- **Status**: Accepted
- **Context**: After auditioning 12 free-tier Gemini TTS samples side by side at `/#/audition`, the founder approved **`Kore`** for Malaysian Malay (`ms-MY`) and **`Aoede`** for English (`en-US`), while maintaining the strict AED 0 / zero-billing policy.
- **Decision**: Set `gemini` (`Kore` for `ms-MY`, `Aoede` for `en-US`) as the default provider in `scripts/audio/sync.mjs` and `scripts/audio/providers.mjs`. Support automatic free-tier model stepping across Gemini TTS models (`gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts`, `gemini-3.1-flash-tts-preview`, `gemini-2.5-flash-preview-tts`), partial-progress lockfile persistence on rate-limit stops, `ffmpeg` 24 kHz 48 kbps mono MP3 transcoding, and auto-generation of `src/curriculum/audioManifest.ts` + lazy `src/curriculum/audioInlineBundle.ts` (for `blob:` preview fallback, excluded from Workbox precache).
- **Consequences**: 100% of current curriculum audio (36/36 clips, 390.3 KB) is pre-generated, cached offline in the PWA, and plays identically across mobile, desktop, and cloud preview environments at AED 0; future lessons only require running `npm run audio:sync`.

## ADR-012: Lightweight Gamification, 15-State Rimau Animations & Procedural Web Audio SFX
- **Date**: 2026-12-16
- **Status**: Accepted
- **Context**: Before expanding the curriculum, LearnMalayLah needed Duolingo-caliber responsiveness, warmth, and emotional feedback (combos, mascot reactions, celebration screens, original sounds, haptics, and accessibility controls) while staying AED 0, mobile-first, lightweight on budget phones, and 100% original in Malaysian identity.
- **Decision**:
  1. Synthesize 13 original sound effects via native Web Audio API (`src/engine/soundEffects.ts`) with zero external files or licenses, automatically yielding to Kore/Aoede pronunciation playback (`isLessonSpeechActive()`).
  2. Animate the existing WebP Rimau mascot across 15 typed states (`src/components/RimauMascot.tsx` + `RimauMascot.css`) using GPU-composited `transform`/`opacity` keyframes and capped DOM particle bursts (`CelebrationParticles.tsx`) — zero heavy animation runtimes or inconsistent regenerated mascot sprites, automatically paused on hidden tabs and reduced motion.
  3. Keep in-lesson consecutive answer combos (`src/engine/combo.ts`) strictly separate from daily streaks with duplicate-submission protection and single-award `completionToken` idempotency.
  4. Persist Sound, Volume, Vibration, Mascot Animation, Celebration, and Reduced Motion preferences in `UserProfile` (backwards-compatible `schemaVersion: 1`), and ship a lazy-loaded dev-only Animation & Feedback Lab at `/#/lab` excluded from production navigation and PWA precache.
- **Consequences**: Responsive, playful Malaysian learning experience with minimal bundle overhead (~35 KB JS / ~15 KB CSS gzipped delta), full WCAG/reduced-motion accessibility, and zero ongoing asset or API cost.

## ADR-013: 30-Lesson Bilingual Curriculum, Visual Illustration Architecture & Non-Robotic Pending-Audio Policy
- **Date**: 2026-12-16
- **Status**: Accepted
- **Context**: Expanding LearnMalayLah from 4 starter lessons to 30 full beginner lessons (`15 EN→MS` + `15 MS→EN`) introduces visual vocabulary exercises, multi-unit dashboard progression, and `137` deduplicated audio phrases that exceed a single day's free-tier Gemini TTS quota while keeping incremental spend strictly at AED 0.
- **Decision**:
  1. Organize each course into 3 collapsible Units × 5 Lessons (`1..15` sequential ordering) stored in modular TypeScript files under `src/curriculum/courses/`, tailored independently to each learner group with zero Indonesian comparisons and explicit `reviewStatus: 'REVIEW_REQUIRED'` tracking (`docs/CURRICULUM_REVIEW_QUEUE.md`).
  2. Add 4 compact single-viewport exercise types (`picture-choice`, `audio-to-picture`, `dialogue-choice`, `vocab-recall`) backed by a reusable 39-asset visual vocabulary catalog (`src/curriculum/illustrations.ts`, `VocabIllustration.tsx`) rendering lightweight original vector SVGs today and structured with `docs/ILLUSTRATION_MANIFEST.json` for optional bulk WebP upgrades via the separate Google Colab NVIDIA GPU pipeline (without touching `feature/ai-speech-experiments`).
  3. Enforce a **non-robotic pending-audio policy** (`src/engine/speech.ts` & `AudioButton.tsx`): lessons never silently substitute robotic browser `speechSynthesis` for unsynced neural clips; instead, pending clips show an honest queued status with full transcripts while `scripts/audio/sync.mjs` preserves partial free-tier progress cleanly across daily quota refreshes.
- **Consequences**: 30 playable lessons, 157 validated exercises, 117 vocabulary items, 39 zero-network-cost vector illustrations, and 69/137 active Kore/Aoede MP3 clips immediately live at AED 0, with the remaining 68 clips resumable automatically via `npm run audio:sync`.

## ADR-014: Malaysian Adventure Roadmap, Mandatory Sequential Unlocking & Travel Passport
- **Date**: 2026-12-16
- **Status**: Accepted
- **Context**: With 30 playable lessons live across Units 1–3, the rectangular lesson list felt too directory-like and allowed accidental jumping into advanced lessons without sequential progression or meaningful unit destination rewards.
- **Decision**:
  1. Replace the rectangular lesson list on `/learn` with a stylized vertical Malaysian Adventure Roadmap (`DashboardPage.tsx`, `RoadmapScenery.tsx`, `roadmapWorlds.ts`) featuring themed Malaysian SVG scenery banners (Unit 1 *Selamat Datang!* KL/Kampung, Unit 2 *Makan & Jalan-Jalan* Mamak/Pasar Malam, Unit 3 *Kehidupan di Malaysia* LRT/Neighbourhood), winding SVG trail connectors, large `68×68 px` circular interactive nodes, Rimau beside the active stop, and an extensible 6-region horizon preview (Penang, Melaka, Langkawi, Cameron Highlands, Sabah, Sarawak).
  2. Enforce mandatory sequential progression (`src/engine/progression.ts`) at both the roadmap UI and `/lesson/:courseId/:lessonId` route level: Lesson 1 starts unlocked, completing any lesson (no perfect score required) unlocks the next, completing all 5 lessons in a unit unlocks the next unit, completed lessons remain replayable, abandoned lessons never unlock future stops, and `en-to-ms` / `ms-to-en` progress stays strictly independent. Include `unlockedOverrides` to support a future placement test cleanly.
  3. Upgrade IndexedDB cleanly to `DB_VERSION = 2` / `schemaVersion: 2` (`src/storage/db.ts`) with non-destructive `v1 → v2` migration, single-award first-time unit completion rewards (`+50 XP` + Malaysian Travel Passport Stamp in `PassportStamp.tsx` & `LessonCelebrationSummary.tsx`), and an integrated Passport drawer on `/learn` without adding new navigation tabs.
  4. Ship a structured GPU artwork manifest at `docs/ROADMAP_ILLUSTRATION_MANIFEST.json` for optional Google Colab NVIDIA GPU artwork upgrades while keeping inline SVG fallbacks for zero-network-cost offline reliability.
- **Consequences**: Engaging, culturally authentic Malaysian progression loop verified across `320×568`–`1280×800` viewports (`0` extra image requests, `39/39` automated tests passing) at AED 0.
- **Amendment (2026-12-16 — Visual & Unlocking Refinement)**:
  - Revised unlocking to **independent per-unit sequential progression**: Lesson 1 of every published unit is unlocked by default so learners can freely explore Unit 1, Unit 2, or Unit 3, while Lessons 2–5 inside each unit remain strictly sequential with route-level lock enforcement; primary CTA highlights the most recently studied unit (`lastStudiedUnitByCourse`).
  - Upgraded the roadmap path to a unified continuous SVG winding trail (`592px` per unit with outer casing, vibrant completed gradients, high-contrast dark-mode dashed lines, inter-unit destination transition bridges, non-overlapping offset label cards, and trail-side Malaysian scenery props) and gave every Travel Passport stamp a distinct vibrant destination palette (emerald/gold KL, orange/red/amber Mamak/Pasar Malam, tropical blue/teal/green Malaysian Local) retained even when locked alongside a corner lock indicator.

## ADR-015: 100% Curriculum Audio Coverage, iOS Safari Range Caching & Web Audio MP3 Fallback
- **Date**: 2026-12-17
- **Status**: Accepted
- **Context**: Real-device phone testing revealed that Web Audio API sound effects worked reliably while spoken vocabulary and sentence audio were missing or silent across Lessons 3–15. Root-cause auditing found three causes: (1) `68/137` clips (`58 ms-MY` + `10 en-US`) were still ungenerated from prior free-tier quota limits (plus `en-ms-u1-l4-ex2` lacked an `audioId`), (2) Workbox precaching `.mp3` files returned `200 OK` without HTTP `206 Partial Content` Range headers (which breaks iOS Safari `<audio>`), and (3) `speech.ts` created separate `<audio>` elements per tap and ran async fallback outside the user gesture.
- **Decision**:
  1. Complete **100% (`137/137`)** static MP3 coverage (`77 ms-MY Kore` + `60 en-US Aoede`) at AED 0 using official Google Gemini free-tier REST TTS models with automatic fallback to official Gemini Live API (`gemini-3.1-flash-live-preview` / `gemini-2.5-flash-native-audio-latest`) guarded by `outputAudioTranscription` verbatim verification, max-duration checks, and EBU R128 (`-16 LUFS`) loudness normalization via `ffmpeg`.
  2. Remove `.mp3` files from Workbox precache (`vite.config.ts`) and serve them through a Range-enabled `CacheFirst` runtime cache (`learnmalaylah-audio-v2`, `rangeRequests: true`, `statuses: [0, 200]`) so iOS Safari receives proper HTTP `206 Partial Content` responses while cutting initial PWA precache size in half (`1632.93 KiB → 818.63 KiB`).
  3. Rebuild `src/engine/speech.ts` around a single shared `playsinline` `HTMLAudioElement` (`defaultPlaybackRate` + `playbackRate` for iOS slow-speed stickiness) paired with a synchronously gesture-unlocked Web Audio API (`AudioContext.decodeAudioData`) fallback + in-memory `AudioBuffer` cache, zero overlap (`stopSpeech()` resets previous button UI states & stops SFX), Lesson Intro **Preview Key Phrases** audio rows, and always-visible feedback `Slow` playback buttons.
  4. Enforce 100% coverage permanently via `npm run audio:validate` (`scripts/audio/validate.mjs` checking `ffprobe` validity, `ffmpeg volumedetect` non-silence, vocab/sentence/listening coverage, and `dist/audio/`) and `src/curriculum/__tests__/curriculum.test.ts`.
- **Consequences**: 100% (`137/137`) valid, non-silent, loudness-normalized `Kore`/`Aoede` MP3s (`1,570.0 KB` total) ready for offline mobile PWA learning at AED 0, with honest disclosure of Gemini free-tier commercial caveats (EEA/UK/Switzerland requires Paid Tier, Azure Speech, or native Malaysian recordings prior to commercial launch there) and native-speaker pronunciation review tracking.

## ADR-016: Simplified Learner UX, Personal Vocabulary Unlocking, Complete Offline Downloads & Safe Progress Backups
- **Date**: 2026-12-17
- **Status**: Accepted
- **Context**: Real-device founder testing found the app felt too heavy and dictionary-like for complete beginners (crowded landing page, repeated course-switcher controls on dashboard/reference, unrestricted word list, oversized lesson intro panels, inconsistent button/checkbox sizes, and no explicit offline download manager).
- **Decision**:
  1. **Welcoming 3-Screen Onboarding & Returning-Learner Bypass (`OnboardingPage.tsx`, `LandingPage.tsx`, `db.ts`)**: Replace the multi-question intake with Welcome → Language Selection (Malaysian Malay / English) → Optional Daily Goal (`5/10/15m`) → Start Learning. Auto-migrate existing users with saved progress as `onboardingCompleted: true` and redirect returning learners away from `/onboarding`.
  2. **Settings-Only Language Switching (`DashboardPage.tsx`, `ReferencePage.tsx`, `SettingsPage.tsx`)**: Remove course-switching controls from Dashboard and Vocabulary and remove redundant course badges from Lesson Intro; centralize switching inside **Settings → Learning → Learning Language** while preserving independent bilingual progression, vocabulary, and passport stamps.
  3. **Personal "My Vocabulary" (`src/engine/vocabulary.ts`, `ReferencePage.tsx`, `AppLayout.tsx`)**: Rename `Reference` nav tab to `Vocabulary` (`Kosa Kata` in `ms-to-en`), hide words from unfinished/abandoned lessons (including direct `/reference` links), deduplicate across lessons/replays, and use tap-to-expand progressive disclosure rows with equal-sized Normal + Slow audio buttons.
  4. **Standardized Touch Controls (`global.css`, `ToggleSwitch.tsx`, `AudioButton.tsx`)**: Adopt the larger `44–52px` button baseline, equal-height/width Normal+Slow audio pairs, equal-width segmented option groups, and uniform `52×30px` accessible `role="switch"` toggles across Settings' 6 simplified categories.
  5. **Complete Offline Course Downloads (`src/engine/offlineAssets.ts`)**: Download complete HTTP `200` responses for all `137` MP3 clips directly into Workbox's Range-enabled `learnmalaylah-audio-v2` cache (never caching partial `206` responses) plus core app assets into `learnmalaylah-offline-core-v1`, with resume support, measured storage usage, honest browser eviction notice, and progress-safe removal.
  6. **Versioned Progress Backup & Duplicate-Proof Merge (`src/storage/backup.ts`)**: Export versioned JSON backups (`backupVersion: 1`, zero secrets), validate imports before applying, show a clear preview, and offer duplicate-proof **Merge** or confirmed **Replace** (compatible with legacy v1/v2 backups).
- **Consequences**: Beginner-friendly, mobile-first learning flow (`46/46` Vitest tests passing, `835.44 KiB` PWA precache + `1.53 MB` on-demand offline audio pack) at AED 0.

## ADR-017: Microlearning Restructuring, Dedicated Grammar Lessons, Zero Answer Leaks, Spoken-Content Audio Audit & PWA Installation Guide
- **Date**: 2026-12-18
- **Status**: Accepted
- **Context**: Real-device iPhone testing surfaced five educational and usability gaps: (1) early lessons packed too many unrelated vocabulary items and grammar concepts together, (2) the fixed `Begin Lesson` dock covered `Learn More` on mobile Lesson Intro unless the learner held elastic overscroll, (3) picture-to-word placeholders (`e.g. Air`) and pre-submission register/hint badges leaked graded answers, (4) several recordings spoke extra sentences or mismatched displayed lemmas (`Selamat petang` spoke `"Selamat petang, apa khabar?"`; grammar lemmas shared unrelated example clips), and (5) first-time mobile visitors lacked a clear **Download App** guide for iOS Safari / Android PWA installation.
- **Decision**:
  1. **Focused Microlearning & 6 Dedicated Grammar Lessons (`en-ms-unit1-micro.ts`, `ms-en-unit1-grammar.ts`, `GrammarIntroPanel.tsx`, `progression.ts`)**: Split overloaded Unit 1 lessons into 2–3 word focused micro-lessons (10 active-recall exercises each) and integrate 6 dedicated Grammar lessons (`3 EN→MS`: *Mahu vs. Nak*, *Kita vs. Kami* pronoun scenarios, *Malay Word Order* progressive ladder; `3 MS→EN`: *Pronouns & "We"*, *English Word Order*, *Polite Requests*) rendered as distinct rounded-square `G` book nodes on the dynamic-length Malaysian Adventure Roadmap, backed by non-destructive `LEGACY_LESSON_SPLIT_MAP` migration so existing learners are never trapped or stripped of XP/stamps.
  2. **Spaced Mistake Reintroduction & Zero Answer Leaks (`LessonPage.tsx`, `VocabIllustration.tsx`, `validate.mjs`)**: Reinsert missed exercises 3 questions ahead (max 1 retry, `microXp = 0`, no combo inflation); remove all answer-leaking placeholders, pre-submission `RegisterBadge`/`opt.hint` clues, autocorrect hints, and graded SVG `aria-label` leaks; enforce zero-placeholder-leak validation permanently in `npm run curriculum:validate`.
  3. **True `100dvh` Flex Lesson Shell (`LessonPage.css`)**: Replace fixed bottom docking with a `height: 100dvh` flex column (`flex: 1; min-height: 0; overflow-y: auto` stage + `position: relative; flex-shrink: 0` action dock) so `Begin Lesson` can never obscure `Learn More` on iOS Safari.
  4. **Exact Spoken-Content Audio Audit & Dev Audio Review Lab (`scripts/audio/audit-accuracy.mjs`, `AudioReviewPage.tsx`, `offlineAssets.ts`)**: Audit all MP3s with batched free-tier `gemini-3.5-flash-lite` verbatim transcription, tighten Gemini TTS prompts, synthesize 12 exact `Kore`/`Aoede` clips (`ms-my-selamat-petang` fixed + trimmed to `1.32s`, plus exact `Kita`, `Kami`, `Mahu`, `Nak`, `Saya`, `Jom!`, `Apa khabar?`, `Water`, `We are`, `My house key`, `This is my house key.`), bump Workbox audio cache to `learnmalaylah-audio-v3` (`2026-12-18-v2`), and ship lazy dev-only `/#/audio-review` (excluded from main nav & PWA precache) with honest `PENDING_HUMAN_REVIEW` tracking.
  5. **PWA "Download App" Installation UX (`src/engine/pwaInstall.ts`, `InstallAppModal.tsx`)**: Capture `beforeinstallprompt` on Android/Desktop and provide a 6-step visual iOS Safari **Share → Add to Home Screen** modal from Landing, Onboarding Screen 1, and Settings → Offline Learning, automatically hidden when running in standalone installed PWA mode.
- **Consequences**: 38 playable lessons (`244` exercises, `125` vocab items, `147/147` verified MP3s, `51/51` Vitest tests, `0` console errors, `0` overflow across `320px–1280px`) delivered at AED 0 while preserving full backward compatibility and honest real-device/human-review boundaries.

## ADR-018: Guided Listen & Learn Engine, Honest Acoustic Phrase Alignment, Unit 2–3 Audio Alignment & Pre-Beta Readiness Audit
- **Date**: 2026-12-28
- **Status**: Accepted
- **Context**: Beginners needed a dedicated, low-anxiety listening pathway that connects spoken Malaysian Malay and English directly to written transcripts, individual word pronunciations, and real Malaysian situations without punitive penalties or fabricated word timings.
- **Decision**:
  1. **Guided Listen & Learn Engine (`GuidedListeningCard.tsx`, `speech.ts`, `types.ts`)**: Add `lessonKind: 'listening'` and a dedicated `guided-listening` exercise type supporting all 6 modes (`read-along`, `meaning`, `missing-word`, `passage`, `independent`, `dialogue`), equal-sized `48px` blue **Listen** (`Play`/`Pause`/`Resume`) and **Slow** (`0.72×`) controls, `44px` unlimited **Replay**, real playback progress tracking across both `HTMLAudioElement` and Web Audio API fallback, tappable single-word pronunciations without overlap, hidden-word masking (`_____`), penalty-free transcript toggles, and post-submission translation/vocab reveal.
  2. **10 Bilingual Listening Lessons & Blue Headphones Roadmap Nodes (`en-ms-listening.ts`, `ms-en-listening.ts`, `DashboardPage.tsx`)**: Place 5 listening lessons per course (End of Unit 1, Middle & End of Unit 2, Middle & End of Unit 3; 50 guided listening exercises total) rendered as distinct blue headphones (`L`) nodes on the Malaysian Adventure Roadmap while preserving existing progress, XP, and earned passport stamps non-destructively.
  3. **Honest Acoustic Phrase Alignment (`scripts/audio/align-phrases.mjs`, `audioAlignments.ts`)**: Because local word-level forced aligners are not installed in the zero-budget cloud environment, measure real acoustic pauses via `ffmpeg silencedetect` to generate verified phrase/turn timestamps (`25 / 50` guided listening clips in `verified-phrase` mode with zero-layout-shift background highlighting) and keep the remaining `25 / 50` honestly as `static-transcript` — never fabricating evenly spaced word timings.
  4. **Exact Audio Expansion & Cache v4 (`offlineAssets.ts`, `vite.config.ts`, `AudioReviewPage.tsx`)**: Synthesize 46 exact Kore/Aoede MP3 clips at AED 0 (36 new listening clips + 10 exact Unit 2–3 single-word vocabulary clips), verify all clips via `gemini-3.5-flash-lite` verbatim audit + `audio:validate -- --check-dist` (`192` valid MP3s, `2,589.6 KB`), bump Range-enabled offline cache to `learnmalaylah-audio-v4` (`2026-12-28-v3`), and surface alignment badges in lazy dev-only `/#/audio-review`.
  5. **Private Beta Readiness Audit (`docs/BETA_READINESS_AUDIT.md`)**: Audit all 10 beta readiness areas honestly without activating analytics, ads, mandatory registration, or paid services.
- **Consequences**: 48 playable lessons (`294` exercises, `135` vocab items, `192` verified MP3s, `52/52` tests passing, `0` horizontal overflow across `320px–1280px`) delivered at AED 0.

## ADR-019: Pre-Launch Optional Accounts, Cloudflare Workers + D1 Sync, Opt-In Weekly Leaderboard, Heart System & Account Migration Readiness
- **Date**: 2026-12-28
- **Status**: Accepted
- **Context**: Ahead of public launch and workspace migration to a new Google Antigravity account, LearnMalayLah needed zero-cost (`AED 0`) backend, authentication, cloud sync, opt-in weekly leaderboard, configurable heart/recovery infrastructure, rewarded-ad readiness, and complete handoff documentation — while preserving Guest Mode, existing 48 lessons / 192 MP3s, bottom navigation, and zero billing during Private Beta.
- **Decision**:
  1. **Zero-Cost Backend Architecture (`wrangler.toml`, `migrations/0001_initial_schema.sql`, `worker/`)**: Pair **Firebase Authentication** (Spark Free Plan, Google + Email/Password, lazy-loaded client SDK) with **Cloudflare Workers** + **Cloudflare D1 SQLite**. `worker/auth.ts` verifies RS256 Firebase ID tokens via standard Web Crypto (`crypto.subtle`) against Google's official JWKS endpoint with zero Node-only dependencies or Admin private keys.
  2. **IndexedDB `schemaVersion: 3` & Per-Account Scope Isolation (`src/storage/db.ts`, `src/storage/backup.ts`, `src/engine/cloudSync.ts`)**: Non-destructively migrate v1/v2 guest states to v3 (`hearts`, `entitlements`, `syncQueue`, `weeklyXp`), isolate signed-in account local storage by UID (`account_state_<uid>`), automatically save pre-migration backups (`savePreMigrationBackup`), merge progress deterministically without naively summing XP totals, and flush idempotent events (`eventId`) when online.
  3. **Opt-In Weekly Leaderboard (`src/engine/weeklyWindow.ts`, `worker/index.ts`, `LeaderboardPage.tsx`)**: Rank consenting (`leaderboard_opt_in = 1`, `13+`, non-email username) registered accounts on a **Monday 00:00 Malaysia Time (`UTC+8`)** weekly cycle with server-authoritative XP validation, duplicate event rejection, zero fabricated production users, and strict exclusion of rewarded ads and imported backups from competitive scores.
  4. **Configurable Heart System & Offline Recovery (`src/config/heartsConfig.ts`, `src/engine/hearts.ts`, `HeartPracticePage.tsx`, `HeartsModal.tsx`)**: Start at `5/5`, deduct `-1` idempotently on genuine first-pass incorrect graded answers only (never on retries, replays, or teaching screens; learners can always finish an in-progress lesson at `0` hearts), auto-refill `+1` per `60` minutes with backward clock-rollback guard, and offer offline-ready Free Heart Recovery Practice (`/practice-hearts`, `+2` hearts, `0` hearts risked).
  5. **Modular Rewarded Ads & Owner Feature Flags (`src/engine/rewardedAds.ts`, `src/config/featureFlags.ts`)**: Keep `liveRewardedAdsEnabled: false` and `futurePremiumEntitlementsEnabled: false` strictly enforced in Private Beta, provide a clearly badged `SimulatedRewardedAdProvider` test flow (`+3` hearts idempotent, blocked offline, `5/day` cap), and prepare `EntitlementsState` (`free | premium`) without exposing payment UI.
  6. **Complete Account Migration Handoff**: Document all setup, D1 provisioning, auth, and migration steps in `docs/ACCOUNT_MIGRATION.md`, `docs/AUTHENTICATION_SETUP.md`, `docs/DATABASE_ARCHITECTURE.md`, `docs/HEARTS_AND_ADS.md`, and `.env.example` (zero secrets committed).
- **Consequences**: Full pre-launch account, sync, social, and monetization infrastructure verified by automated unit/API/security tests (`63/63` Vitest tests) and production build at AED 0, ready for seamless continuation under a new Google account and one-time owner activation of Firebase Auth & Cloudflare D1.

## ADR-020 · Chapter 2 placement and the learning map

The beta UI uses the progression engine for access, completion and the active unit. Each course can resume in Chapter 2 after a signed-in learner confirms the consequences. This stores the entry lesson in the existing per-course unlock overrides and sets the resume unit. The normal unit sequence and reward checks still read lesson records. Backup merges combine overrides per direction so a learner can restore the choice. IndexedDB uses its existing version and fields.

Chapter seals require all playable lessons in that chapter. Destination stamps use unit completion. Profile lists these separately from achievements and contains the Settings shortcut. Local browser QA uses isolated sessions, mock APIs and free tooling.

## ADR-021 · Full-Screen Animated House Test Advertisements & Reward Lifecycle Safety

- **Date**: 2026-12-29
- **Status**: Accepted
- **Context**: The initial Private Beta rewarded test ad used a small pop-up card and a 1-second tick loop that could briefly display `0s` alongside `"Skip (0 Hearts)"` or continue ticking in background tabs.
- **Decision**:
  1. Replace the card preview with four original, full-screen (`100vw × 100dvh`, safe-area aware, scroll-locked) animated Rimau promotional scenes (`Heart Rescue`, `Discover Malaysia`, `Speak With Confidence`, `Streak Celebration`) in `src/components/HouseAdStage.tsx`, `src/components/houseTestAds.ts`, and `src/components/HouseAdOverlay.css` using lightweight inline SVG + GPU-composited CSS animations (zero paid services, zero commercial ad SDKs).
  2. Drive the 5-second countdown with a monotonic foreground-only active-time accumulator (`50ms` interval) with synchronous `document.visibilityState === 'hidden'` pausing (`visibilitychange` / `pagehide`), transitioning atomically to `'completed'` the instant `remainingMs <= 0` so `0s` + `"Skip (0 Hearts)"` can never appear.
  3. Enforce single-claim protection (`claimedRef` + `claiming` + `HeartsModal` in-flight transaction `Set`), respect `reducedMotion` and `sfxEnabled`, and preserve `liveRewardedAdsEnabled: false` and the server-side `REWARDED_AD_SSV_ENABLED` guard.
- **Consequences**: Immersive, responsive (`320px–1440px`) house test ads with deterministic completion, safe background pausing, and full unit/browser verification at AED 0.


## ADR-027: Centralized Gamification Coordinator & Pre-Generated Celebration Audio (2026-12-30)
- **Decision**: Coordinate daily streak celebrations (including 3/7/14/30/50/100/365 milestones), heart recovery animations (Ad Catch +3, Free Beta Gift +2, 3-in-a-row Combo +1), and unit/chapter completion through a centralized `GamificationFeedbackProvider` + `createGamificationDeduper`, backed by 10 pre-generated MP3 tracks (`public/audio/gamification/`, 264 KB total) synthesized at AED 0.
- **Rationale**: Prevents duplicate celebration replays across React re-renders or app reopens, guarantees heart animations only fire after confirmed `delta > 0` balance mutations, prevents audio overlap with lesson speech and house ads, and keeps runtime cost strictly AED 0 with offline PWA support.

## ADR-028: Speaking Experience V2, Dual Recognition & Private Beta Auto-Tiered Quotas (2026-12-30)
- **Decision**:
  1. Make Google-authenticated speaking placement synchronous and deterministic at `startLesson()` across 48 curated exercises (including Displayed Unit 1 Lesson 4 in both courses: `en-ms-u1-l2b` and `ms-en-u1-l3`), keeping exercises visible when quota is exhausted with **Type instead** and **Skip speaking**.
  2. Simplify `LessonSpeakingExercise.tsx` to a clean single-card mobile-first UI with distinct red (`"Not quite! Try again."`), green (recognized), and neutral info (mic/silence/network) states, zero heart penalty, and a browser **Web Speech API** basic fallback (`webSpeechFallback.ts`, exact `ms-MY` / `en-US`, local preference, explicit consent, zero Cloudflare AI calls) offered once advanced Whisper quota is exhausted.
  3. Enforce server-authoritative tiered daily quotas in `QuotaGuardDO` (`OWNER_ADMIN_UIDS` → up to **30/day**; `privateBetaMode: true` → automatic **10/day** for all verified Google learners without individual allowlisting; `privateBetaMode: false` → configurable public default **3/day** via `/#/admin` with zero redeploy) under the hard **8,000-Neuron/day** global cap, rolling 7-day adaptive throttling, atomic reservations, and emergency kill switch.
- **Rationale**: Eliminates late-injection race conditions, simplifies private-beta tester onboarding without weakening server-side Google auth or AED 0 Neuron caps, and gives learners a graceful zero-cost fallback when advanced daily attempts run out.

## ADR-029: Practical Learning & Travel Companion Design Constraints (2026-12-30)
- **Decision**: (1) The optional Placement assessment is a *learning recommendation*: it grants **no** XP, lessons, streaks, passport stamps or chapter seals, is explicitly not a CEFR exam, and only sets a unit-unlock override for signed-in learners (guest restrictions preserved). (2) The 104-phrase Travel Phrasebook and 9 culture cards live in `src/curriculum/` (`travelPhrasebook.ts`, `cultureCards.ts`), reuse bundled audio, are guest-accessible, are all `REVIEW_REQUIRED`, and offer opt-in offline audio via Cache Storage. (3) Personal vocabulary favourites/collections/placement results are optional `ProgressState` fields (no IndexedDB version bump). (4) Owner "Learning & Private Beta Insights" is aggregate-only and **samples the 150 most recently updated `user_progress` rows** to stay within D1 free-tier reads — it is explicitly an approximation.
- **Rationale**: Honest, privacy-conscious practical features at AED 0 without altering progression rules or schema.

## ADR-030: Final Subscription Handoff — GitHub as Source of Truth, Auto-Deploy Caveat, Code-Default Speaking Flags (2026-12-30)
- **Decision**: (1) GitHub (`main` + preserved branches + immutable recovery tags; final tag `final-subscription-handoff-v2-2026-12-30`) is the durable source of truth; AI-generated offline archives are convenience copies only. (2) `feature/ai-speech-experiments` stays unmerged research. (3) Cloudflare Workers Builds auto-deploys every push to `main` without test gating; this is accepted for the beta but flagged in `AGENTS.md`/`docs/PUBLIC_LAUNCH_CHECKLIST.md` (add CI before public launch). (4) Speaking stays enabled in auto-builds through code defaults (`src/ai/flags.ts`, in-code speaking Worker URL) rather than Cloudflare dashboard build variables, after the earlier production incident where speaking exercises disappeared; manual deploys still pass explicit `VITE_*` variables. (5) Private D1 exports, credentials, UIDs and tester emails never enter Git or sanitized archives. (6) `docs/START_HERE.md` is the single definitive onboarding document; older narrative docs are historical.
- **Consequences**: A new agent or developer can maintain the app independently of Antigravity using only GitHub plus the founder's own Cloudflare/Firebase accounts.
