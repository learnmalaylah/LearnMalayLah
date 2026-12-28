# LearnMalayLah — Owner Operations Manual (`docs/OWNER_MANUAL.md`)

This manual lets you run, update, and recover LearnMalayLah independently without needing Gemini Pro or frequent code edits.

## 1. What You Can Change Directly in `/#/admin` (No Code or Redeploy Needed)

- **Hearts Rules**: Max hearts (1–10), incorrect penalty (0–2), auto-refill minutes (15–180), practice reward (1–5), rewarded-ad hearts (1–5), daily ad cap (0–10), hearts ON/OFF.
- **AI Speaking Limits**: Public speaking toggle, per-user daily cap (hard-clamped ≤10), global daily Neuron budget (hard-clamped ≤8,000), emergency kill switch, maintenance message.
- **Advertising Controls**: Live rewarded ads toggle (keep OFF in Private Beta), test/demo ads toggle, approval status, daily cap, emergency kill switch.
- **App Settings**: Maintenance mode, private beta mode, global announcement banner, leaderboards ON/OFF, friends ON/OFF, notifications ON/OFF.
- **Users & Entitlements**: Search learners, suspend/restore accounts (preserves all progress), toggle `premium-preview` entitlements (zero billing), delete accounts on legitimate request, inspect audit logs.
- **Feedback Inbox**: Filter reports by status/category, triage (`new` → `investigating` → `resolved` → `dismissed`).
- **Curriculum Editor & Audio Review**: Download CSV template, dry-run validate new lessons, save versioned drafts, publish or rollback releases, and mark audio clips reviewed.

## 2. What Still Requires Source Code + Redeploy

- Adding new UI pages, visual themes, or new exercise renderers.
- Changing Cloudflare Worker bindings or CORS origins (`wrangler.toml`, `workers/speaking-api/wrangler.toml`).
- Bundling new MP3 audio files into `public/audio/` (requires `npm run build && npx wrangler deploy`).

## 3. Free-Tier Limits & Cost Guardrails (AED 0)

| Service | Free Tier Limit | Enforced Guardrail |
| :--- | :--- | :--- |
| Cloudflare Workers | 100,000 req/day | Static assets served at edge; lightweight D1 queries |
| Cloudflare D1 (`learnmalaylah-db`) | 5M reads/day, 100k writes/day, 5 GB | Aggregated daily analytics; no per-exercise DB calls |
| Cloudflare Workers AI (`whisper-large-v3-turbo`) | 10,000 Neurons/day | Hard 8,000 Neurons/day cap (20% reserve) + 10 attempts/user/day + 10s max clip |
| Firebase Auth (`learnmalaylah-85c6b`) | Spark Free (50k MAU) | Email/Password + Google Sign-In only; zero billing attached |

## 4. Backup, Rollback & Account Handoff

- **Instant Git Rollback**: `git checkout pre-sprint-main-backup-2026-12-28` then `npm run build && npx wrangler deploy`.
- **Cloudflare Worker Rollback**: `npx wrangler rollback` (reverts to previous deployment version in seconds).
- **Permanent Infrastructure Ownership**: GitHub (`learnmalaylah/LearnMalayLah`), Firebase (`learnmalaylah-85c6b`), and Cloudflare (`3ddb499a5adc63d83f23077e65f3fc05`) all remain under your permanent LearnMalayLah owner account. Cancelling Gemini Pro has **zero impact** on the live app.
- **Connecting a New Free Antigravity / AI Session**: Clone `https://github.com/learnmalaylah/LearnMalayLah`, read `AGENTS.md` and `NEXT_TASK.md`, and provide a scoped Cloudflare API token only when deploying. Never commit tokens or secrets to Git.
