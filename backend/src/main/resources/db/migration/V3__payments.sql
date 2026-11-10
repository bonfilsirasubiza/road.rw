-- V3: Real payment provider integration (Stripe).
-- Payment intents + provider webhook events (+ links on existing tables).
-- Written idempotently (IF NOT EXISTS) because dev uses ddl-auto=update:
-- Hibernate may already have created these objects; Flyway must not fail.
-- In production ddl-auto=validate, this migration is the single source of truth.

BEGIN;

-- Real-money charge/authorisation intents (source of truth for external payment lifecycle).
CREATE TABLE IF NOT EXISTS payment_intents (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT       NOT NULL,
    amount_minor        BIGINT       NOT NULL,
    currency            VARCHAR(3)   NOT NULL,
    payment_method      VARCHAR(255) NOT NULL,
    purpose             VARCHAR(30)  NOT NULL,
    status              VARCHAR(30)  NOT NULL DEFAULT 'REQUIRES_PAYMENT_METHOD',
    provider_name       VARCHAR(30)  NOT NULL,
    provider_payment_id VARCHAR(100),
    client_secret       VARCHAR(500),
    idempotency_key     VARCHAR(100) NOT NULL,
    description         VARCHAR(500),
    fee_minor           BIGINT,
    succeeded_at        TIMESTAMP,
    created_at          TIMESTAMP    NOT NULL,
    updated_at          TIMESTAMP    NOT NULL,
    metadata_json       TEXT,
    CONSTRAINT uk_payment_intents_idempotency UNIQUE (idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_payment_intents_user_id ON payment_intents (user_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_provider_payment_id ON payment_intents (provider_payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_intents_status ON payment_intents (status);

-- Persisted provider webhook events. Replayed events are idempotent no-ops.
CREATE TABLE IF NOT EXISTS payment_events (
    id                  BIGSERIAL PRIMARY KEY,
    payment_intent_id   BIGINT,
    provider_event_id   VARCHAR(200) NOT NULL,
    provider_payment_id VARCHAR(100),
    type                VARCHAR(40)  NOT NULL,
    signature_valid     BOOLEAN      NOT NULL,
    payload_json        TEXT,
    processed           BOOLEAN      NOT NULL DEFAULT FALSE,
    processed_at        TIMESTAMP,
    processing_error    VARCHAR(500),
    received_at         TIMESTAMP    NOT NULL,
    CONSTRAINT uk_payment_events_provider_event UNIQUE (provider_event_id)
);

CREATE INDEX IF NOT EXISTS idx_payment_events_provider_payment_id ON payment_events (provider_payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_events_processed ON payment_events (processed);
CREATE INDEX IF NOT EXISTS idx_payment_events_payment_intent_id ON payment_events (payment_intent_id);

-- Link between admin finance rows and external intents.
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS payment_intent_id BIGINT;

-- Provider payout rows now carry the provider-side payout id for reconciliation.
ALTER TABLE provider_payouts ADD COLUMN IF NOT EXISTS provider_payout_id VARCHAR(100);
ALTER TABLE provider_payouts ADD COLUMN IF NOT EXISTS provider_name VARCHAR(30);

CREATE INDEX IF NOT EXISTS idx_transactions_payment_intent_id ON transactions (payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_provider_payouts_provider_payout_id ON provider_payouts (provider_payout_id);

COMMIT;