-- V53 (rewritten): the `stories` table already exists (V38). Extend it
-- additively with the duration/visibility/music columns the portal needs.
ALTER TABLE stories ADD COLUMN IF NOT EXISTS duration_days  INTEGER NOT NULL DEFAULT 1;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS visibility     VARCHAR(20) NOT NULL DEFAULT 'public';
ALTER TABLE stories ADD COLUMN IF NOT EXISTS has_music      BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS thumbnail_url  VARCHAR(500);
ALTER TABLE stories ADD COLUMN IF NOT EXISTS music_track_id BIGINT;
ALTER TABLE stories ADD COLUMN IF NOT EXISTS caption_color  VARCHAR(20);

CREATE INDEX IF NOT EXISTS idx_stories_expires ON stories (expires_at);
CREATE INDEX IF NOT EXISTS idx_stories_visible ON stories (active_until, visibility);
