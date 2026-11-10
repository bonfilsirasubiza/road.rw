-- V56: engagement ledger used by TickService.
-- Counts are actions PERFORMED by the actor by default ("given"); the metric is
-- configurable via settings.tick_metric (given|received).
CREATE TABLE IF NOT EXISTS engagement_events (
    id            BIGSERIAL PRIMARY KEY,
    actor_id      BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_user_id BIGINT,
    type          VARCHAR(30) NOT NULL,
    reference_type VARCHAR(40),
    reference_id  BIGINT,
    created_at    TIMESTAMP   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_engagement_actor ON engagement_events (actor_id, type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_engagement_target ON engagement_events (target_user_id, type);
CREATE UNIQUE INDEX IF NOT EXISTS uq_engagement_once
    ON engagement_events (actor_id, type, reference_type, reference_id)
    WHERE reference_type IS NOT NULL AND reference_id IS NOT NULL;
