-- V22__message_window_and_wallet_ledger.sql
-- P1 core money + limit rules.
--
-- 1) message_allowance gains a rolling 24h window (window_start, window_count)
--    so the free tier is "10 messages per 24h" instead of "10 messages ever".
--    The pair is bumped by ONE conditional upsert, so the reset, the increment
--    and the limit check all happen under a single row lock.
--
-- 2) transactions becomes the append-only wallet ledger: provider_ref and
--    idempotency_key are UNIQUE so a replayed webhook or a double-clicked
--    withdraw can never produce a second row. users.wallet_balance is the
--    cached balance, always written inside the same transaction as the ledger
--    row it belongs to.

-- ---------------------------------------------------------------- 1) window
ALTER TABLE message_allowance
    ADD COLUMN IF NOT EXISTS window_start  TIMESTAMP(6),
    ADD COLUMN IF NOT EXISTS window_count  INT NOT NULL DEFAULT 0;

COMMENT ON COLUMN message_allowance.window_start IS
  'Start of the current 24h free-message window. NULL until the first message.';
COMMENT ON COLUMN message_allowance.window_count IS
  'Messages sent inside the current window. Reset to 0 when the window expires.';

-- ---------------------------------------------------------------- 2) ledger
ALTER TABLE transactions
    ADD COLUMN IF NOT EXISTS provider_ref     VARCHAR(120),
    ADD COLUMN IF NOT EXISTS idempotency_key  VARCHAR(120),
    ADD COLUMN IF NOT EXISTS phone            VARCHAR(40),
    ADD COLUMN IF NOT EXISTS note             VARCHAR(255),
    ADD COLUMN IF NOT EXISTS updated_at       TIMESTAMP(6);

-- Replay safety / double-click safety. Partial-unique so legacy rows without a
-- reference do not collide on the first migration.
CREATE UNIQUE INDEX IF NOT EXISTS ux_transactions_provider_ref
    ON transactions (provider_ref) WHERE provider_ref IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_transactions_idempotency_key
    ON transactions (idempotency_key) WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_transactions_user_status
    ON transactions (user_id, status, created_at DESC);

-- Every pre-existing row is pending/completed bookkeeping without a provider
-- reference; stamping updated_at keeps the column honest for the status card.
UPDATE transactions SET updated_at = created_at WHERE updated_at IS NULL;

COMMENT ON TABLE transactions IS
  'Append-only wallet ledger. Balance = SUM(completed deposits) - SUM(completed+pending withdrawals); '
  'users.wallet_balance caches it and is only ever written inside the same DB transaction.';