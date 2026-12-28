-- LearnMalayLah D1 Migration 0003: Owner Admin, Runtime Config, Feedback Inbox,
-- Privacy-Conscious Analytics, Custom Curriculum Releases, Friends, Notifications,
-- Rewarded Ad Claims, and Audio Review Status.
--
-- Purely additive (CREATE TABLE IF NOT EXISTS). Never modifies or drops existing
-- users, user_progress, learning_events, heart_transactions, or weekly_leaderboard rows.

CREATE TABLE IF NOT EXISTS runtime_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version INTEGER NOT NULL DEFAULT 1,
  config_json TEXT NOT NULL,
  updated_by TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  actor_uid TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT,
  details_json TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS user_moderation (
  uid TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'active',
  reason TEXT DEFAULT '',
  updated_by TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback_reports (
  id TEXT PRIMARY KEY,
  uid TEXT,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  priority TEXT NOT NULL DEFAULT 'normal',
  app_version TEXT DEFAULT '',
  course_id TEXT DEFAULT '',
  unit_id TEXT DEFAULT '',
  lesson_id TEXT DEFAULT '',
  exercise_id TEXT DEFAULT '',
  device_category TEXT DEFAULT 'unknown',
  description TEXT NOT NULL,
  contact_opt_in TEXT DEFAULT '',
  internal_notes TEXT DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_feedback_status_created ON feedback_reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_lesson ON feedback_reports(lesson_id);

CREATE TABLE IF NOT EXISTS analytics_daily_events (
  date_key TEXT NOT NULL,
  event_name TEXT NOT NULL,
  dimension TEXT NOT NULL DEFAULT 'all',
  count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (date_key, event_name, dimension)
);

CREATE TABLE IF NOT EXISTS custom_curriculum_releases (
  version INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT NOT NULL DEFAULT 'draft',
  label TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  published_at INTEGER
);

CREATE TABLE IF NOT EXISTS friend_relationships (
  id TEXT PRIMARY KEY,
  requester_uid TEXT NOT NULL,
  addressee_uid TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_friends_requester ON friend_relationships(requester_uid, status);
CREATE INDEX IF NOT EXISTS idx_friends_addressee ON friend_relationships(addressee_uid, status);

CREATE TABLE IF NOT EXISTS user_notifications (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_uid ON user_notifications(uid, created_at DESC);

CREATE TABLE IF NOT EXISTS rewarded_ad_claims (
  claim_id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  date_key TEXT NOT NULL,
  provider TEXT NOT NULL,
  hearts_granted INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rewarded_ad_uid_date ON rewarded_ad_claims(uid, date_key);

CREATE TABLE IF NOT EXISTS audio_review_status (
  audio_id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'unreviewed',
  notes TEXT DEFAULT '',
  updated_by TEXT,
  updated_at INTEGER NOT NULL
);
