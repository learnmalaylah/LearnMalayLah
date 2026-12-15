# LearnMalayLah — Testing & Quality Assurance Strategy

## 1. Automated Verification Suite

All checks must pass before committing any milestone:

| Check | Command | Purpose |
| :--- | :--- | :--- |
| Static Lint | `npm run lint` | ESLint checks for React hooks, TypeScript hygiene, and unused variables |
| Type Safety | `npm run typecheck` | Strict `tsc --noEmit` verification across app, engine, storage, and curriculum |
| Unit & Component Tests | `npm run test` | Vitest + React Testing Library verifying core engine logic, persistence, and interactive lesson flows |
| Production Build | `npm run build` | Verifies TypeScript compilation, Vite bundling, and PWA service worker generation |

## 2. Test Coverage Focus

1. **Answer Evaluation Engine (`src/engine/__tests__/evaluator.test.ts`)**:
   - Exact standard answer matching.
   - Accepted alternative & conversational variants (e.g., `Saya mahu makan` vs `Saya nak makan`).
   - Case, whitespace, and punctuation normalization.
   - Word-match and sentence-builder ordering checks.
2. **Spaced Repetition & Gamification (`src/engine/__tests__/srs.test.ts`)**:
   - SM-2-inspired ease factor and interval progression on `good` / `hard` / `again` ratings.
   - Due queue sorting and mastery percentage computation.
   - Streak continuation, same-day idempotency, and gentle reset behavior.
3. **Curriculum Integrity (`src/curriculum/__tests__/curriculum.test.ts`)**:
   - Both course directions (`en-to-ms` and `ms-to-en`) contain valid playable lessons.
   - Every lesson carries `registerFocus`, `culturalMicroNote`, and explicit `reviewStatus`.
   - Unique IDs across all courses, units, lessons, exercises, and vocabulary items.
4. **Interactive UI Flow (`src/App.test.tsx`)**:
   - Landing page renders USP and allows starting guest onboarding or jumping directly into learning.
   - Course switching between English → Malay and Malay → English.
   - Completing an exercise shows explicit feedback and explanation.

## 3. Manual & Browser Verification Checklist

- [ ] Desktop layout (1280×800) — landing, onboarding, dashboard, lesson player, review, reference, settings.
- [ ] Mobile layout (390×844) — responsive spacing, no horizontal overflow, >=44px tap targets, bottom navigation.
- [ ] Light mode and Dark mode visual contrast and readability.
- [ ] Playable Lesson 1 end-to-end in `English → Malay`.
- [ ] Playable Lesson 1 end-to-end in `Malay → English`.
- [ ] Reload persistence test: verify completed lesson XP, streak, and review queue survive a full browser refresh via IndexedDB.
- [ ] Zero console errors or unhandled promise rejections.
