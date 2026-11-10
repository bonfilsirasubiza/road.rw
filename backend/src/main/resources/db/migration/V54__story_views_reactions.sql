-- V54 (rewritten): story_views and story_reactions already exist (V40).
-- Add additive columns and a reply-tracking table for Part 2 chat integration.
ALTER TABLE story_views ADD COLUMN IF NOT EXISTS source VARCHAR(20);
ALTER TABLE story_reactions ADD COLUMN IF NOT EXISTS reaction VARCHAR(20);

CREATE TABLE IF NOT EXISTS story_replies (
    id          BIGSERIAL PRIMARY KEY,
    story_id    BIGINT    NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    author_id   BIGINT    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message     TEXT      NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_story_replies_story ON story_replies (story_id, created_at);
