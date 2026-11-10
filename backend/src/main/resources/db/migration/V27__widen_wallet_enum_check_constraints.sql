-- Widen two CHECK constraints to match every value the application can write.
--
-- Both were narrower than the Java enums, so a database built purely from the
-- migrations (i.e. production) rejected real money movements that worked in
-- development (where Hibernate created the schema without these constraints).
--
--   transactions_transactions_type_check omitted WALLET_TOPUP  -> every wallet
--       top-up failed to persist (WalletService.deposit).
--   wallet_ledger_entries_kind_check omitted PLATFORM_FEE_EARNED,
--       WITHDRAWAL_FEE and WITHDRAWAL_REFUND -> gift platform fees, cash-out
--       fees and cash-out refunds failed to persist.
--
-- See docs/LOGIC-RISK-REGISTER.md risks #2 and #3.

ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_type_check;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_type_check CHECK (
    (((type)::text = ANY ((ARRAY[
        'BOOKING_PAYMENT'::character varying,
        'REFUND'::character varying,
        'PAYOUT'::character varying,
        'SUBSCRIPTION'::character varying,
        'WALLET_TOPUP'::character varying
    ])::text[])))
);

ALTER TABLE public.wallet_ledger_entries DROP CONSTRAINT IF EXISTS wallet_ledger_entries_kind_check;
ALTER TABLE public.wallet_ledger_entries ADD CONSTRAINT wallet_ledger_entries_kind_check CHECK (
    (((kind)::text = ANY ((ARRAY[
        'TOP_UP'::character varying,
        'CARD_SENT'::character varying,
        'CARD_RECEIVED'::character varying,
        'REDEMPTION'::character varying,
        'REFUND'::character varying,
        'PROFILE_LIKE'::character varying,
        'ADMIN_CREDIT'::character varying,
        'ADMIN_DEBIT'::character varying,
        'PLATFORM_FEE_EARNED'::character varying,
        'WITHDRAWAL_FEE'::character varying,
        'WITHDRAWAL_REFUND'::character varying
    ])::text[])))
);
