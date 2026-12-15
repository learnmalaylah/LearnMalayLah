# LearnMalayLah — AI Agent Operating Rules (`AGENTS.md`)

This file governs all AI coding assistants working in `learnmalaylah/LearnMalayLah` (Antigravity, Codex, Claude, Cursor, or any future provider). Read this file and `docs/STATUS.md` before making changes.

## 1. Non-Negotiable Guardrails

1. **Zero Incremental Budget (AED 0)**: Never add paid APIs, enable billing, integrate commercial SDKs requiring payment, or assume founder ChatGPT Plus / Google AI Pro subscriptions grant free production API access.
2. **Never Commit Secrets or Credentials**: Never hardcode or commit API keys, tokens, `.env` files, or private user data. Keep `.env.example` placeholder-only.
3. **Malaysian Malay Only (`ms-MY`) — Never Indonesian**: Anchor standard forms to **Dewan Bahasa dan Pustaka (DBP)** usage. Explicitly flag Malaysian-vs-Indonesian differences when helpful. Never accidentally slip Indonesian spellings or vocabulary (`kabar`, `sore`, `nggak`, `bisa` for "can" instead of `boleh`, etc.) into Malaysian Malay lessons without explicit contrast notes.
4. **Provisional Content Labeling**: AI-generated educational content is **provisional** until reviewed by qualified native Malaysian speakers/educators. Every new lesson, exercise, and vocabulary item MUST carry `reviewStatus: 'REVIEW_REQUIRED'` until verified. Never claim AI-drafted Malay content is native-certified.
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
