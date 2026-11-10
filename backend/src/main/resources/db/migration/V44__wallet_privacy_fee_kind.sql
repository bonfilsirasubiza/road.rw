-- Allow the paid photo-privacy fee to be written to the wallet ledger.
-- V27 widened this constraint for every kind the Java enum could produce at
-- the time; PRIVACY_FEE was added afterwards, so production databases built
-- purely from Flyway would reject the debit.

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
        'PRIVACY_FEE'::character varying,
        'PLATFORM_FEE_EARNED'::character varying,
        'WITHDRAWAL_FEE'::character varying,
        'WITHDRAWAL_REFUND'::character varying
    ])::text[])))
);
