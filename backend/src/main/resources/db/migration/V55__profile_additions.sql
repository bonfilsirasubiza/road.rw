-- V55 (rewritten to PostgreSQL): profile additions.
-- users.bio already exists in the baseline; relationship_status is new and
-- separate from the legacy marital_status enum so nothing existing is altered.
ALTER TABLE users ADD COLUMN IF NOT EXISTS relationship_status     VARCHAR(30);
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_road_manager         BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS road_manager_enabled_at TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_photo_original  VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_photo_filtered  VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_photo_filter    VARCHAR(30);

CREATE INDEX IF NOT EXISTS idx_users_road_manager ON users (is_road_manager);
