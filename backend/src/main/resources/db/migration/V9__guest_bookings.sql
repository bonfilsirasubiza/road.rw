-- V9: Guest bookings (public landing checkout without an account).
--
-- 1. bookings.client_user_id becomes nullable (guest bookings have no user).
-- 2. Add guest contact columns (name/email/phone) + is_guest flag.
-- 3. Extend bookings.status CHECK with PENDING_ADMIN_REVIEW (guest request
--    awaiting admin approval) and REJECTED (admin declined the request).
--    Drop/re-add is idempotent so fresh databases built from V1 migrate cleanly.

BEGIN;

ALTER TABLE public.bookings ALTER COLUMN client_user_id DROP NOT NULL;

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS is_guest boolean NOT NULL DEFAULT false;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS guest_name character varying(120);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS guest_email character varying(190);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS guest_phone character varying(40);

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_status_check;

ALTER TABLE public.bookings ADD CONSTRAINT bookings_status_check CHECK (
    (((status)::text = ANY ((ARRAY[
        'REQUESTED'::character varying,
        'PENDING_ADMIN_REVIEW'::character varying,
        'CONFIRMED'::character varying,
        'DECLINED'::character varying,
        'COMPLETED'::character varying,
        'CANCELLED'::character varying,
        'REJECTED'::character varying
    ])::text[])))
);

COMMIT;