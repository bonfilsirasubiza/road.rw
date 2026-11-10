-- Race-proof idempotency for reference-based point awards.
--
-- The application checks existsBy(user, action, refType, refId) before inserting,
-- but that is a check-then-act: two concurrent identical awards could both pass
-- the check and insert two ledger rows for the same reference. A partial unique
-- index makes the second insert fail at the database, which the application
-- pipeline now serializes behind a SELECT ... FOR UPDATE on the user row.
CREATE UNIQUE INDEX IF NOT EXISTS uq_points_transactions_ref
    ON public.points_transactions (user_id, action, ref_type, ref_id)
    WHERE ref_type IS NOT NULL;
