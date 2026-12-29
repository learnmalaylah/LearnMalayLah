-- LearnMalayLah D1 Migration 0004: Owner Audio Overrides & Query Optimization Indexes
-- Purely additive (CREATE TABLE/INDEX IF NOT EXISTS). Zero impact on existing data.

CREATE TABLE IF NOT EXISTS audio_overrides (
  audio_id TEXT PRIMARY KEY NOT NULL,
  mime_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Speeds up public /api/curriculum/published lookup without scanning archived drafts
CREATE INDEX IF NOT EXISTS idx_curriculum_releases_status_ver
  ON custom_curriculum_releases (status, version DESC);

-- Speeds up server-side suspension checks on authenticated learner endpoints
CREATE INDEX IF NOT EXISTS idx_user_moderation_status
  ON user_moderation (uid, status);
