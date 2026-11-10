-- Section 3 (charged in the customer's chosen currency): lock the FX snapshot
-- on the payment intent. The charge is derived server-side from base_amount_minor
-- at fx_rate and never recomputed, so a later published-rate change cannot alter
-- what the customer is charged. All columns are NULL for intents paid in the base
-- currency (RWF) and for every pre-existing row, so this is fully additive.

ALTER TABLE payment_intents ADD COLUMN base_currency    VARCHAR(3);
ALTER TABLE payment_intents ADD COLUMN base_amount_minor BIGINT;
ALTER TABLE payment_intents ADD COLUMN fx_rate          NUMERIC(18, 8);
ALTER TABLE payment_intents ADD COLUMN fx_locked_at     TIMESTAMP;
