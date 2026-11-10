-- V47 (rewritten to PostgreSQL): configurable purchase plans.
-- New table only; the legacy subscription_plans/user_subscriptions tables are
-- left untouched and remain the source of truth for tier access.
CREATE TABLE IF NOT EXISTS plans (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(50)  NOT NULL,
    price_frw     BIGINT       NOT NULL DEFAULT 0,
    duration_days INTEGER      NOT NULL DEFAULT 1,
    kind          VARCHAR(20)  NOT NULL DEFAULT 'daily',
    tier          VARCHAR(20),
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order    INTEGER      NOT NULL DEFAULT 0,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_plans_kind ON plans (kind);
CREATE INDEX IF NOT EXISTS idx_plans_active ON plans (is_active);

-- Daily is fixed by product spec (1,000 FRW / 24h).
-- Monthly price is a PLACEHOLDER (15,000 FRW) aligned with the existing UI;
-- it is flagged for confirmation and can be changed from Super Admin settings.
INSERT INTO plans (name, price_frw, duration_days, kind, tier, is_active, sort_order) VALUES
    ('Daily',    1000,  1,   'daily',    'PLUS',     TRUE, 1),
    ('Monthly',  15000, 30,  'monthly',  'PLUS',     TRUE, 2),
    ('Platinum', 90000, 365, 'platinum', 'PLATINUM', TRUE, 3)
ON CONFLICT (kind) DO NOTHING;
