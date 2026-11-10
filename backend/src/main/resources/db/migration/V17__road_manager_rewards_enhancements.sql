-- V17: Road Manager eligibility + Rewards enhancements + Gift/Cash-out fees
--
-- 1) managed_profile_links: add created_by_manager flag to track manager-created links
--    for revocation UX (owner can revoke immediately)
-- 2) user_subscriptions: source already supports 'IN_PERSON' (length 20)
-- 3) reputation_badges: no schema change needed, logic handles WEALTH threshold
-- 4) road_card_instances: add platform_fee, net_amount for 25% gift fee
-- 5) wallet_withdrawals: new table for cash-out requests with 20% fee, superAdmin review
-- 6) chat_suggestions: new table for road manager chat suggestions
-- 7) notifications.type CHECK: append the three WALLET_WITHDRAWAL_* values.
--    Existing rows are preserved and the previous constraint is only relaxed, never
--    narrowed, so types added by other migrations stay valid.

BEGIN;

-- 1) managed_profile_links: add created_by_manager
ALTER TABLE public.managed_profile_links
    ADD COLUMN IF NOT EXISTS created_by_manager boolean DEFAULT false;

COMMENT ON COLUMN public.managed_profile_links.created_by_manager IS
    'True if the manager created this link via Add New Person (owner can revoke immediately).';

-- 2) user_subscriptions.source already accepts 'IN_PERSON' (VARCHAR(20)). No change.

-- 3) reputation_badges: no schema change. WEALTH threshold logic in service.

-- 4) road_card_instances: add platform fee tracking for 25% gift fee.
--    Backfill so pre-existing rows keep their full amount as the net value; without
--    this, historical cards would report net_amount = 0 and look like a 100% fee.
ALTER TABLE public.road_card_instances
    ADD COLUMN IF NOT EXISTS platform_fee bigint DEFAULT 0,
    ADD COLUMN IF NOT EXISTS net_amount bigint DEFAULT 0;

UPDATE public.road_card_instances
SET net_amount = amount
WHERE net_amount = 0 AND platform_fee = 0 AND amount <> 0;

ALTER TABLE public.road_card_instances
    ALTER COLUMN net_amount SET DEFAULT 0;

COMMENT ON COLUMN public.road_card_instances.platform_fee IS
    'Platform fee (25%) retained in system treasury for gift sends.';

COMMENT ON COLUMN public.road_card_instances.net_amount IS
    'Amount received by recipient after platform fee deduction.';

-- 5) wallet_withdrawals: cash-out requests with 20% fee + superAdmin review
CREATE TABLE IF NOT EXISTS public.wallet_withdrawals (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    amount_requested bigint NOT NULL,
    fee_amount bigint NOT NULL,
    net_amount bigint NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'PENDING_REVIEW',
    payout_method varchar(20),
    payout_details jsonb,
    reviewed_by bigint REFERENCES public.users(id) ON DELETE SET NULL,
    reviewed_at timestamp,
    admin_notes varchar(500),
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallet_withdrawals_user_id ON public.wallet_withdrawals(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_withdrawals_status ON public.wallet_withdrawals(status);

-- Constraints are added only when absent so the migration stays re-runnable.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'wallet_withdrawals_status_check'
    ) THEN
        ALTER TABLE public.wallet_withdrawals
            ADD CONSTRAINT wallet_withdrawals_status_check CHECK (
                (status)::text = ANY ((ARRAY[
                    'PENDING_REVIEW'::character varying,
                    'APPROVED'::character varying,
                    'REJECTED'::character varying,
                    'PAID'::character varying,
                    'CANCELLED'::character varying
                ])::text[]));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'wallet_withdrawals_amounts_check'
    ) THEN
        ALTER TABLE public.wallet_withdrawals
            ADD CONSTRAINT wallet_withdrawals_amounts_check CHECK (
                amount_requested > 0 AND fee_amount >= 0 AND net_amount >= 0
                    AND amount_requested = fee_amount + net_amount
            );
    END IF;
END $$;

COMMENT ON TABLE public.wallet_withdrawals IS
    'Member cash-out requests: 20% platform fee, superAdmin reviews before payout.';

-- 6) chat_suggestions: road manager contextual chat prompts
CREATE TABLE IF NOT EXISTS public.chat_suggestions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    link_id bigint REFERENCES public.managed_profile_links(id) ON DELETE SET NULL,
    trigger_type varchar(30) NOT NULL,
    title varchar(200) NOT NULL,
    body varchar(1000) NOT NULL,
    action_label varchar(50),
    action_endpoint varchar(100),
    action_payload jsonb,
    read_at timestamp,
    created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_chat_suggestions_user_unread ON public.chat_suggestions(user_id, read_at) WHERE read_at IS NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chat_suggestions_trigger_check'
    ) THEN
        ALTER TABLE public.chat_suggestions
            ADD CONSTRAINT chat_suggestions_trigger_check CHECK (
                (trigger_type)::text = ANY ((ARRAY[
                    'ROAD_MANAGER_REQUEST_RECEIVED'::character varying,
                    'ROAD_MANAGER_REQUEST_REVOKED'::character varying,
                    'ROAD_MANAGER_ACCESS_GRANTED'::character varying,
                    'ROAD_MANAGER_PERMISSION_CHANGED'::character varying
                ])::text[]));
    END IF;
END $$;

COMMENT ON TABLE public.chat_suggestions IS
    'Contextual chat suggestions for road manager workflow (why request/revoke, etc.).';

-- 7) notifications.type: append the three WALLET_WITHDRAWAL_* values.
--    PASSPORT_UPDATED and the CONNECTION_CLOSE_*/FRIEND_REQUEST_*/CONNECTION_CHAT_SUGGESTED
--    values are deliberately preserved here; the constraint is widened, not replaced.
ALTER TABLE public.notifications
    DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (
    ((type)::text = ANY ((ARRAY[
        'INTRODUCTION_RECEIVED'::character varying,
        'INTRODUCTION_ACCEPTED'::character varying,
        'INTRODUCTION_DECLINED'::character varying,
        'INTRODUCTION_CANCELLED'::character varying,
        'CONNECTION_CREATED'::character varying,
        'CONNECTION_REMOVED'::character varying,
        'CONNECTION_CLOSE_REQUESTED'::character varying,
        'CONNECTION_CLOSE_APPROVED'::character varying,
        'CONNECTION_CLOSE_DECLINED'::character varying,
        'CONNECTION_CLOSE_CANCELLED'::character varying,
        'CONNECTION_CHAT_SUGGESTED'::character varying,
        'FRIEND_REQUEST_RECEIVED'::character varying,
        'FRIEND_REQUEST_ACCEPTED'::character varying,
        'FRIEND_REQUEST_DECLINED'::character varying,
        'FRIEND_REQUEST_CANCELLED'::character varying,
        'MESSAGE'::character varying,
        'MOMENT_COMMENT'::character varying,
        'MOMENT_REACTION'::character varying,
        'BOOKING_REQUESTED'::character varying,
        'BOOKING_CONFIRMED'::character varying,
        'BOOKING_DECLINED'::character varying,
        'BOOKING_COMPLETED'::character varying,
        'REVIEW_RECEIVED'::character varying,
        'ACCOUNT_VERIFIED'::character varying,
        'ACCOUNT_SECURITY'::character varying,
        'PROFILE_LIKED'::character varying,
        'PARTNER_APPLICATION_RECEIVED'::character varying,
        'PARTNER_ACCOUNT_APPROVED'::character varying,
        'PARTNER_ACCOUNT_REJECTED'::character varying,
        'SUBSCRIPTION_ACTIVATED'::character varying,
        'SUBSCRIPTION_CHANGED'::character varying,
        'ROAD_MANAGER_REQUEST'::character varying,
        'ROAD_MANAGER_ACCEPTED'::character varying,
        'ROAD_MANAGER_DECLINED'::character varying,
        'ROAD_MANAGER_REQUEST_CANCELLED'::character varying,
        'ROAD_MANAGER_REVOKED'::character varying,
        'ROAD_MANAGER_PROFILE_UPDATED'::character varying,
        'ROAD_MANAGER_STATUS_UPDATED'::character varying,
        'ROAD_MANAGER_APPOINTMENT_CREATED'::character varying,
        'ROAD_MANAGER_APPOINTMENT_UPDATED'::character varying,
        'ROAD_MANAGER_APPOINTMENT_CANCELLED'::character varying,
        'ROAD_MANAGER_APPOINTMENT_CONFIRMED'::character varying,
        'ROAD_MANAGER_ANNOUNCEMENT'::character varying,
        'MESSAGE_ALLOWANCE_WARNING'::character varying,
        'MESSAGE_ALLOWANCE_REACHED'::character varying,
        'PASSPORT_UPDATED'::character varying,
        'WALLET_WITHDRAWAL_REQUESTED'::character varying,
        'WALLET_WITHDRAWAL_APPROVED'::character varying,
        'WALLET_WITHDRAWAL_REJECTED'::character varying
    ])::text[])));

COMMIT;
