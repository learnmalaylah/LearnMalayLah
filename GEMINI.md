# LearnMalayLah — Gemini & Antigravity Workspace Guide (`GEMINI.md`)

Welcome to **LearnMalayLah**. Follow `AGENTS.md` strictly, plus these session startup steps so you can resume work immediately without redundant discovery.

## Session Startup Checklist

1. Read `docs/STATUS.md` to see completed milestones, current test status, and immediate next tasks.
2. Read `docs/ARCHITECTURE.md` and `docs/CURRICULUM.md` before editing core engine or content schemas.
3. Read `docs/DECISIONS.md` so you do not inadvertently reverse settled product or engineering decisions (e.g., AED 0 constraint, local-first IndexedDB, no punitive hearts, Vanilla CSS design tokens, mobile-first design, and teaching authentic Malaysian Malay `ms-MY` directly without Indonesian comparisons).

## Cloud-First Workflow Notes

- The founder develops from a MacBook with overheating constraints and relies on **Antigravity Remote Agents** and cloud-based development.
- Avoid heavy local compilation pipelines, Docker containers, local LLMs, or unnecessary background processes.
- Keep `npm run dev`, `npm run build`, `npm run test`, `npm run lint`, and `npm run typecheck` fast and reliable.

## Quick Commands

| Task | Command |
| :--- | :--- |
| Dev server | `npm run dev` |
| Type check | `npm run typecheck` |
| Lint | `npm run lint` |
| Unit & component tests | `npm run test` |
| Production build | `npm run build` |
| Preview production build | `npm run preview` |

## Documentation Map

- `README.md` — Project overview, setup, and architecture summary
- `AGENTS.md` — Cross-provider AI rules and guardrails
- `docs/PRODUCT.md` — Vision, personas, research synthesis, validation & monetization strategy
- `docs/ARCHITECTURE.md` — Technical stack, local-first IndexedDB storage, PWA, future Supabase sync
- `docs/DESIGN_SYSTEM.md` — Malaysian palette, typography, Rimau mascot, accessibility tokens
- `docs/CURRICULUM.md` — Register-aware curriculum schema, DBP reference, review workflow
- `docs/ROADMAP.md` — Progressive 8-milestone roadmap and future-funding disclosures
- `docs/DECISIONS.md` — Architecture Decision Records (ADRs)
- `docs/TESTING.md` — Verification strategy and test coverage
- `docs/STATUS.md` — Current progress checkpoint and known gaps
