-- LearnMalayLah Cloudflare D1 Initial Schema (Migration 0001)
-- Compatible with SQLite / Cloudflare D1 (Free Tier: 5M reads/day, 100k writes/day, 5GB storage)
-- Data Minimization: Private email addresses are NOT stored in public profile or leaderboard tables.

CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY NOT NULL,
  provider TEXT NOT NULL DEFAULT 'email',
  username TEXT NOT NULL DEFAULT '',
  avatar_id TEXT NOT NULL DEFAULT 'rimau-classic',
  active_course TEXT NOT NULL DEFAULT 'en-to-ms',
  email_verified INTEGER NOT NULL DEFAULT 0,
  leaderboard_opt_in INTEGER NOT NULL DEFAULT 0,
  age_confirmed_13_plus INTEGER NOT NULL DEFAULT 0,
  -- Future monetization readiness (Stage 10: defaults to free; no billing active in Private Beta)
  entitlement_tier TEXT NOT NULL DEFAULT 'free',
  unlimited_hearts INTEGER NOT NULL DEFAULT 0,
  ad_free INTEGER NOT NULL DEFAULT 0,
  extra_features_json TEXT NOT NULL DEFAULT '[]',
  -- Reserved for future league system (inactive in v1 weekly rankings)
  league_id TEXT DEFAULT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_leaderboard_opt_in
  ON users (leaderboard_opt_in, updated_at DESC);

CREATE TABLE IF NOT EXISTS user_progress (
  uid TEXT PRIMARY KEY NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 3,
  total_xp INTEGER NOT NULL DEFAULT 0,
  streak_current INTEGER NOT NULL DEFAULT 0,
  streak_longest INTEGER NOT NULL DEFAULT 0,
  streak_last_active TEXT DEFAULT NULL,
  best_answer_combo INTEGER NOT NULL DEFAULT 0,
  total_reviews_completed INTEGER NOT NULL DEFAULT 0,
  hearts_current INTEGER NOT NULL DEFAULT 5,
  hearts_max INTEGER NOT NULL DEFAULT 5,
  hearts_last_refill_at INTEGER NOT NULL,
  ad_claims_today INTEGER NOT NULL DEFAULT 0,
  ad_claims_date_key TEXT DEFAULT NULL,
  last_ad_claim_at INTEGER DEFAULT NULL,
  state_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS learning_events (
  event_id TEXT PRIMARY KEY NOT NULL,
  uid TEXT NOT NULL,
  event_type TEXT NOT NULL,
  course_id TEXT DEFAULT NULL,
  lesson_id TEXT DEFAULT NULL,
  week_key TEXT DEFAULT NULL,
  awarded_xp INTEGER NOT NULL DEFAULT 0,
  is_competitive_eligible INTEGER NOT NULL DEFAULT 1,
  payload_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_learning_events_uid_created
  ON learning_events (uid, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_learning_events_uid_week
  ON learning_events (uid, week_key);

CREATE TABLE IF NOT EXISTS heart_transactions (
  tx_id TEXT PRIMARY KEY NOT NULL,
  uid TEXT NOT NULL,
  source TEXT NOT NULL,
  delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_heart_transactions_uid_created
  ON heart_transactions (uid, created_at DESC);

CREATE TABLE IF NOT EXISTS weekly_leaderboard (
  week_key TEXT NOT NULL,
  uid TEXT NOT NULL,
  weekly_xp INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (week_key, uid),
  FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_weekly_leaderboard_rank
  ON weekly_leaderboard (week_key, weekly_xp DESC, updated_at ASC);

CREATE TABLE IF NOT EXISTS rate_limits (
  rate_key TEXT PRIMARY KEY NOT NULL,
  window_start INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 1
);
