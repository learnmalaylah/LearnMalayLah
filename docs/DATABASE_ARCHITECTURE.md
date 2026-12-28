# LearnMalayLah — Cloudflare Workers & D1 Database Architecture

## 1. Provisioned Free-Tier Infrastructure (AED 0)

- **Existing Cloudflare Worker**: `learnmalaylah` (`https://learnmalaylah.learnmalaylah.workers.dev`)
- **Cloudflare Account ID**: `3ddb499a5adc63d83f23077e65f3fc05`
- **Existing Cloudflare D1 Database**: `learnmalaylah-db` (`database_id = "34a639d8-dbb0-43fe-a2f5-89e16b30d8bb"`, binding `DB`, Asia Pacific)
- **Worker Routing**: `run_worker_first = ["/api/*", "/__/auth/*"]` in `wrangler.toml` ensures API and Safari auth proxy routes always execute the Worker before SPA asset fallback.
- **Offline Client**: IndexedDB (`learnmalaylah-db`, `schemaVersion: 3`) with per-UID storage scope isolation (`src/storage/db.ts`).

## 2. Verified D1 Schema (`migrations/0001_initial_schema.sql`)

Applied and verified via `npx wrangler d1 migrations apply learnmalaylah-db --local` (12 SQL statements executed cleanly):

| Table | Purpose | Key Safeguards |
| :--- | :--- | :--- |
| `users` | Public display profile, avatar, active course, opt-in flags, future entitlements | `uid` PK; zero plaintext email stored |
| `user_progress` | Authoritative total XP, streaks, hearts balance & refill anchor, full state JSON | `uid` PK, `ON DELETE CASCADE` |
| `learning_events` | Idempotent event ledger (`lesson_completed`, `review_rated`, etc.) | `event_id` PK prevents duplicate XP; splits personal vs competitive weekly XP |
| `heart_transactions` | Idempotent heart penalty/recovery ledger | `tx_id` PK prevents duplicate reward claims |
| `weekly_leaderboard` | Competitive weekly XP per MYT week (`Monday 00:00 UTC+8`) | `(week_key, uid)` PK, ranked index |
| `rate_limits` | Per-UID fixed-window rate limiter (`60 req/min` prod) | `rate_key` PK |

## 3. Remote D1 Migration Status

`migrations/0001_initial_schema.sql` has been **applied and verified on remote Cloudflare D1 (`learnmalaylah-db`, APAC `v3-prod`)** (`12` commands executed in `1.94ms`, all 6 application tables verified, `0` leftover test rows).

For future migrations (`0002_*.sql`, etc.):

```bash
npx wrangler d1 migrations apply learnmalaylah-db --remote
npx wrangler d1 execute learnmalaylah-db --remote --command "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"
```

Once pushed to `main`, Cloudflare Workers Builds automatically deploys the updated `wrangler.toml` + `./dist` + `worker/index.ts` to `https://learnmalaylah.learnmalaylah.workers.dev`.
