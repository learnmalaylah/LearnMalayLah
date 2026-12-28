# LearnMalayLah — Cloudflare Workers & D1 Database Architecture

## 1. Free-Tier Architecture Decision (AED 0)

- **Auth**: Firebase Authentication (Spark Free Plan) — zero custom password storage.
- **API**: Cloudflare Workers (`worker/index.ts`, Free Tier: 100,000 requests/day).
- **Database**: Cloudflare D1 SQLite (`migrations/0001_initial_schema.sql`, Free Tier: 5M reads/day, 100k writes/day, 5 GB storage).
- **Offline Client**: Browser IndexedDB (`learnmalaylah-db`, `schemaVersion: 3`) with per-UID storage isolation (`src/storage/db.ts`).

## 2. Schema Overview (`migrations/0001_initial_schema.sql`)

| Table | Purpose | Key Indexes & Safeguards |
| :--- | :--- | :--- |
| `users` | Public display profile, avatar, active course, opt-in flags, future entitlements | `uid` PK, `idx_users_leaderboard_opt_in`; **zero plaintext email stored** |
| `user_progress` | Authoritative total XP, streaks, hearts balance & refill anchor, full state JSON | `uid` PK, `ON DELETE CASCADE` |
| `learning_events` | Idempotent event ledger (`lesson_completed`, `review_rated`, etc.) | `event_id` PK prevents duplicate XP; `is_competitive_eligible` splits personal vs weekly XP |
| `heart_transactions` | Idempotent heart recovery/penalty ledger | `tx_id` PK prevents duplicate reward claims |
| `weekly_leaderboard` | Weekly competitive XP per MYT week (`Monday 00:00 UTC+8`) | `(week_key, uid)` PK, `idx_weekly_leaderboard_rank (week_key, weekly_xp DESC, updated_at ASC)` |
| `rate_limits` | Per-UID fixed-window rate limiter (`MAX_REQUESTS_PER_MINUTE`) | `rate_key` PK |

## 3. Authenticated API Endpoints (`worker/index.ts`)

- `GET /api/health` — Public health check + Malaysia Time (`UTC+8`) weekly reset window.
- `GET /api/profile` & `PUT /api/profile` — Fetch/update public username (rejects email addresses), avatar, 13+ confirmation, and explicit leaderboard opt-in.
- `POST /api/sync/migrate` — Safe idempotent guest-to-account migration (retains `Math.max` total XP; imported backups never inflate competitive weekly rankings).
- `POST /api/sync/events` — Idempotent event batch ingestion with server-authoritative XP bounds, duplicate rejection, and automatic MYT weekly leaderboard updates.
- `POST /api/hearts/reward` — Server-verified idempotent `+2` practice / `+3` rewarded-ad heart recovery with cap at `5` and daily ad limit.
- `GET /api/leaderboard/weekly` — Paginated rankings of consenting (`leaderboard_opt_in = 1`) users only; zero fake users; includes trusted server MYT countdown.
- `DELETE /api/account` — Full cascading erasure of all user rows across all 5 user tables.

## 4. One-Time Cloudflare D1 Provisioning Commands

```bash
# 1. Create production D1 database
npx wrangler d1 create learnmalaylah-db

# 2. Paste the returned database_id into wrangler.toml

# 3. Apply versioned SQL migrations
npx wrangler d1 migrations apply learnmalaylah-db --remote

# 4. Build static SPA and deploy Worker + Assets together
npm run build
npx wrangler deploy
```

## 5. Free-Tier Usage Monitoring

Monitor daily Worker invocations and D1 read/write rows in **Cloudflare Dashboard → Workers & Pages → Overview / D1**. Rate limiting (`MAX_REQUESTS_PER_MINUTE=60`) and bounded batch sizes (`<= 50` events/request) protect free-tier quotas.
