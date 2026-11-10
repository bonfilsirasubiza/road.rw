-- V48 (rewritten): the `subscriptions` table already exists in the baseline.
-- Extend it additively instead of creating a duplicate table. Existing columns
-- (plan, active, expires_at) keep working for the legacy tier flow.
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS plan_id      BIGINT;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS kind         VARCHAR(20) NOT NULL DEFAULT 'monthly';
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS duration_days INTEGER    NOT NULL DEFAULT 30;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_subscriptions_user   ON subscriptions (user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan   ON subscriptions (plan_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_active ON subscriptions (user_id, active);
