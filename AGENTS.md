# LearnMalayLah — AI Agent Operating Rules (`AGENTS.md`)

This file governs all AI coding assistants working in `learnmalaylah/LearnMalayLah` (Antigravity, Codex, Claude, Cursor, or any future provider). Read this file and `docs/STATUS.md` before making changes.

## 1. Non-Negotiable Guardrails

1. **Zero Incremental Budget (AED 0)**: Never add paid APIs, enable billing, integrate commercial SDKs requiring payment, or assume founder ChatGPT Plus / Google AI Pro subscriptions grant free production API access.
2. **Never Commit Secrets or Credentials**: Never hardcode or commit API keys, tokens, `.env` files, or private user data. Keep `.env.example` placeholder-only.
3. **Authentic Malaysian Malay (`ms-MY`) Only — No Unnecessary Cross-Country Comparisons**: Anchor standard forms to **Dewan Bahasa dan Pustaka (DBP)** usage and natural Malaysian everyday speech. Maintain Malaysian linguistic accuracy internally and never slip non-Malaysian spellings or vocabulary into lessons. Do **not** include comparisons with Indonesian (*Bahasa Indonesia*) or other regional languages in beginner-facing content (landing page, onboarding, dashboard, lessons, vocabulary, explanations, feedback, cultural notes, reference, review, tooltips, notifications, or future AI features). Directly teach the authentic Malaysian Malay word, meaning, pronunciation, and natural Malaysian usage.
4. **Honest Provisional Content Governance**: AI-generated educational content is **provisional** until reviewed by qualified native Malaysian speakers/educators. Every new lesson, exercise, and vocabulary item MUST carry `reviewStatus: 'REVIEW_REQUIRED'` in curriculum data and be tracked in internal documentation / curriculum status disclosures (e.g., Settings/About) — do not clutter learner-facing dashboard or lesson cards with internal development badges like "Provisional · Review Pending", and never claim unreviewed content is professionally verified or native-certified.
5. **No Fake AI or Simulated Scoring**: Never disguise deterministic logic, string matching, or browser `speechSynthesis` / `SpeechRecognition` as "AI Tutor" or "AI Pronunciation Scoring". Always label device TTS honestly as a provisional browser preview.
6. **Keep Curriculum Separate from UI**: All courses, units, lessons, exercises, and vocabulary live in typed data modules under `src/curriculum/` — never hardcoded inside React components.
7. **No Punitive Hearts**: Per Deep Research recommendations, do **not** add hearts/lives that lock learners out of lessons for making mistakes. Prioritize retrieval practice, explicit corrective explanations, and mastery.
8. **Data Minimization & Privacy**: Local-first guest mode (IndexedDB) collects no PII. Do not add hidden trackers, legal-name fields, DOB, precise geolocation, or default microphone recording.
9. **Original Malaysian Identity**: Do not copy Duolingo's proprietary owl, icons, copy, or layouts. Keep the original Malayan tiger guide (**Rimau**) warm, observant, respectful, and culturally grounded.

## 2. Architecture & Code Discipline

- **Read before changing architecture**: Review `docs/ARCHITECTURE.md` and `docs/DECISIONS.md` before introducing new libraries, state patterns, or backend integrations.
- **Minimal dependencies**: Keep the bundle fast and lightweight for cloud-first development and low-bandwidth mobile users.
- **No unrelated changes**: Do not delete or rewrite unrelated files.
- **Accessibility (WCAG 2.1 AA)**:
  - Keyboard-navigable interactive controls with visible focus rings (`:focus-visible`).
  - Tap targets >= 44×44 px on mobile.
  - Never use color alone to convey correctness/errors (always include icons and text).
  - Never use light gold text on cream/white backgrounds without verified AA contrast.
  - Provide text transcripts/captions for all listening exercises.
- **Explain migrations**: Whenever the IndexedDB schema or future SQL schema changes, increment the version cleanly, write a non-destructive migration path, and document it in `docs/ARCHITECTURE.md`.

## 3. Mandatory Verification Before Committing

Run all checks from the repository root and confirm they pass without fabricating results:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Verify responsive mobile and desktop layouts in a real browser when UI changes are made. Update `docs/STATUS.md` and `docs/DECISIONS.md` at every completed milestone.

## 4. Post-Subscription Continuity & Production Security Guardrails

A new AI assistant (free Antigravity, Codex, Claude, Cursor, etc.) starting fresh without prior chat history should read these files in order:
1. `docs/START_HERE.md` — **the definitive entry point**: architecture, live infrastructure, inventory, env var/secret names, commands, limitations, copy-ready onboarding prompts.
2. `docs/FINAL_SUBSCRIPTION_HANDOFF.md` — final checkpoint record: deployed vs. documentation commits, verification results, backups, unresolved issues, owner tasks.
3. `NEXT_TASK.md` — current counts (**312 lessons, 20 units/course, 2 chapters, 1,614 exercises, 623 vocab, 48 AI speaking exercises, 104 phrasebook phrases, 9 culture cards, 12 real-life scenarios, 351 curriculum MP3s + 4 house-ad MP3s + 16 celebration MP3s**), final recovery tag (`final-subscription-handoff-v2-2026-12-30`; older tags are never moved) and immediate owner actions.
4. `docs/OWNER_MANUAL.md` & `docs/OWNER_TESTING_CHECKLIST.md` — operate `/#/admin`, activate `OWNER_ADMIN_UIDS` on both Workers, test on physical iPhone/Android, deploy, roll back, back up D1 privately, monitor AED 0 quotas.
5. `docs/FUTURE_CURRICULUM_ROADMAP.md` & `docs/MARKETING_LAUNCH_KIT.md` — Chapters 3–5 roadmap (not built) and private-beta launch copy (EN + BM).
6. `docs/FREE_TIER_OPTIMIZATION.md` & `docs/AI_FINAL_HANDOFF.md` — free-tier capacity, Speaking Experience V2 (`@cf/openai/whisper-large-v3-turbo` + Web Speech API basic fallback), Durable Object quota guard (`privateBetaMode` auto **10/day** for verified Google learners, **30/day** verified owner, **3/day** configurable public default, rolling 7-day adaptive throttling, **8,000 Neurons/day** hard cap with >= 20% reserve), preserved research branches.
7. `docs/ADVERTISING_SETUP.md` & `docs/PUBLIC_LAUNCH_CHECKLIST.md` — rewarded-ad security gates and public launch prerequisites.

**Operating cautions for agents**
- Cloudflare Workers Builds redeploys the main Worker on **every push to `main`** (even docs-only) with no test gating — run the six gates locally before pushing to `main`, preferably merge via a verified feature branch.
- Never move, delete or force-push existing tags or branches (especially `feature/ai-speech-experiments`, which is intentionally unmerged research).
- Never modify credentials, transfer infrastructure, run destructive D1 commands or commit D1 exports unless the owner explicitly asks.
- Do not claim physical-device testing, native linguistic review, legal review, or ad-network approval has happened unless it truly has.

**Rewarded Ad Security Rule**: Replay protection (`claimId`) alone does NOT prove ad completion because web clients can forge HTTP requests. Live rewarded ads (`liveRewardedAdsEnabled`) and `/api/hearts/reward` (`source: "rewarded-ad"`) are hard-blocked on the server unless `REWARDED_AD_SSV_ENABLED="true"` is deployed alongside cryptographic provider Server-Side Verification (SSV). Never bypass or remove this guard.
