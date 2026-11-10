-- V8: Partner application notifications (Phase 5).
--
-- Extend notifications.type CHECK with PARTNER_APPLICATION_RECEIVED,
-- PARTNER_ACCOUNT_APPROVED and PARTNER_ACCOUNT_REJECTED (public partner
-- signup + admin review). Drop/re-add is idempotent like V6/V7.

BEGIN;

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (
    (((type)::text = ANY ((ARRAY[
        'INTRODUCTION_RECEIVED'::character varying,
        'INTRODUCTION_ACCEPTED'::character varying,
        'INTRODUCTION_DECLINED'::character varying,
        'INTRODUCTION_CANCELLED'::character varying,
        'CONNECTION_CREATED'::character varying,
        'CONNECTION_REMOVED'::character varying,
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
        'PARTNER_ACCOUNT_REJECTED'::character varying
    ])::text[])))
);

COMMIT;