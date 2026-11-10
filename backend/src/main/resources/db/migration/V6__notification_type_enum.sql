-- V6: Align notifications.type CHECK constraint with the NotificationType enum.
--
-- The NotificationType enum now includes ACCOUNT_VERIFIED and ACCOUNT_SECURITY
-- (used by the account-trust flows: email verification and password reset). The
-- V1 baseline captures these values, but databases created before this baseline
-- (baselined at V1 rather than rebuilt) keep the Hibernate-generated constraint
-- that ends at REVIEW_RECEIVED, so inserts of the new types fail with a CHECK
-- violation and surface as HTTP 500 on /api/auth/verify-email and
-- /api/auth/reset-password.
--
-- Drop and re-add the constraint with the exact accepted set from the baseline.
-- Idempotent (DROP IF EXISTS) so it is safe on fresh databases where V1 already
-- created the correct constraint.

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
        'ACCOUNT_SECURITY'::character varying
    ])::text[])))
);

COMMIT;