-- wallet_withdrawals.payout_details was created as jsonb, but the Java entity,
-- the service and the API all treat it as a plain string ("account number /
-- phone"). Hibernate binds the String as a varchar, so on a migration-built
-- database (production) every cash-out request failed with:
--   column "payout_details" is of type jsonb but expression is of type character varying
--
-- Align the column with the code. USING keeps any existing JSON payload as text.
-- See docs/LOGIC-RISK-REGISTER.md (money flows) and V27.

ALTER TABLE public.wallet_withdrawals
    ALTER COLUMN payout_details TYPE text USING payout_details::text;
