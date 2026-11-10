-- Section 3 (Expansion): currency rates + immutable server-generated receipts.
-- Additive only. RWF is the base currency (integer minor units, 0 decimals).

CREATE TABLE currency_rates (
    id              BIGSERIAL PRIMARY KEY,
    base_currency   VARCHAR(3)    NOT NULL DEFAULT 'RWF',
    quote_currency  VARCHAR(3)    NOT NULL,
    rate            NUMERIC(18,8) NOT NULL CHECK (rate > 0),
    source          VARCHAR(60)   NOT NULL DEFAULT 'seeded',
    fetched_at      TIMESTAMP     NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP     NOT NULL DEFAULT now(),
    CONSTRAINT uq_currency_rates_quote UNIQUE (quote_currency)
);

-- Reference rates: rate = RWF per 1 unit of quote_currency.
INSERT INTO currency_rates (base_currency, quote_currency, rate, source) VALUES
    ('RWF', 'RWF',      1.00000000, 'seeded'),
    ('RWF', 'USD',   1300.00000000, 'seeded'),
    ('RWF', 'EUR',   1420.00000000, 'seeded'),
    ('RWF', 'GBP',   1660.00000000, 'seeded'),
    ('RWF', 'KES',     10.00000000, 'seeded')
ON CONFLICT (quote_currency) DO NOTHING;

-- Sequential, gapless-looking receipt numbers sourced from a DB sequence.
CREATE SEQUENCE receipt_number_seq START WITH 1000001 INCREMENT BY 1;

CREATE TABLE receipts (
    id                BIGSERIAL PRIMARY KEY,
    receipt_number    VARCHAR(32)   NOT NULL,
    payment_intent_id BIGINT        NOT NULL,
    user_id           BIGINT        NOT NULL,
    currency          VARCHAR(3)    NOT NULL,
    amount_minor      BIGINT        NOT NULL,
    base_currency     VARCHAR(3)    NOT NULL DEFAULT 'RWF',
    base_amount_minor BIGINT        NOT NULL,
    exchange_rate     NUMERIC(18,8) NOT NULL,
    status            VARCHAR(30)   NOT NULL,
    description       VARCHAR(255),
    payload_json      TEXT          NOT NULL,
    verification_code VARCHAR(64)   NOT NULL,
    issued_at         TIMESTAMP     NOT NULL DEFAULT now(),
    CONSTRAINT uq_receipts_number       UNIQUE (receipt_number),
    CONSTRAINT uq_receipts_intent       UNIQUE (payment_intent_id),
    CONSTRAINT uq_receipts_verification UNIQUE (verification_code)
);

CREATE INDEX idx_receipts_user    ON receipts (user_id);
CREATE INDEX idx_receipts_issued  ON receipts (issued_at);
