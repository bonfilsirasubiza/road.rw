-- V49 (rewritten to PostgreSQL): purchase ledger for portal plans/passes.
-- Distinct from the provider-level payment_intents and from transactions so
-- receipts and plan unlock state can be queried together.
CREATE TABLE IF NOT EXISTS payments (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount_frw      BIGINT       NOT NULL DEFAULT 0,
    kind            VARCHAR(20)  NOT NULL DEFAULT 'daily',
    status          VARCHAR(20)  NOT NULL DEFAULT 'pending',
    provider        VARCHAR(30)  NOT NULL DEFAULT 'wallet',
    transaction_id  VARCHAR(120),
    receipt_url     VARCHAR(255),
    subscription_id BIGINT,
    plan_id         BIGINT,
    idempotency_key VARCHAR(120),
    metadata        JSONB,
    created_at      TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_idem ON payments (idempotency_key)
    WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payments_user   ON payments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments (status, kind);
