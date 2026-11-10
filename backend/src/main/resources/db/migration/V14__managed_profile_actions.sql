-- V14: Road Manager "continue after approval" — the actions a manager can
-- actually perform once the owner approves, in real time, fully audited.
--
-- Extends V11:
--   * managed_profile_links gains an operational_status (spec §2 STATUS), an
--     optional expires_at (spec §13 optional expiration period) and a
--     last_managed_action_at stamp for the dashboards.
--   * new managed_appointments table (spec §2 APPOINTMENTS): the manager may
--     plan/reschedule/cancel/confirm appointments subject to the
--     SCHEDULE_APPOINTMENTS grant.
--   * notifications.type CHECK grows the ROAD_MANAGER_* action notifications
--     so owner/manage parties get real-time, auditable updates.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1) managed_profile_links — operational status + optional expiry.
-- ---------------------------------------------------------------------------
ALTER TABLE public.managed_profile_links
    ADD COLUMN IF NOT EXISTS operational_status character varying(30) NOT NULL DEFAULT 'AVAILABLE';

ALTER TABLE public.managed_profile_links
    ADD COLUMN IF NOT EXISTS expires_at timestamp(6) without time zone;

ALTER TABLE public.managed_profile_links
    ADD COLUMN IF NOT EXISTS last_managed_action_at timestamp(6) without time zone;

ALTER TABLE public.managed_profile_links
    DROP CONSTRAINT IF EXISTS managed_profile_links_operational_check;

ALTER TABLE public.managed_profile_links
    ADD CONSTRAINT managed_profile_links_operational_check CHECK (
        ((operational_status)::text = ANY ((ARRAY[
            'AVAILABLE'::character varying,
            'BUSY'::character varying,
            'AWAY'::character varying,
            'AVAILABLE_FOR_APPOINTMENT'::character varying,
            'UNAVAILABLE'::character varying,
            'TEMPORARILY_INACTIVE'::character varying,
            'PAUSED'::character varying
        ])::text[]))
    );

CREATE INDEX IF NOT EXISTS idx_managed_links_active_expiry
    ON public.managed_profile_links (status) WHERE status = 'ACTIVE';

-- ---------------------------------------------------------------------------
-- 2) managed_appointments — appointment scheduling on a managed profile.
--    Plannable/cancellable/reschedulable by an authorized manager (or the
--    owner); status drives the dashboards and the "next appointment" callout.
-- ---------------------------------------------------------------------------
CREATE TABLE public.managed_appointments (
    id bigint NOT NULL,
    managed_profile_link_id bigint NOT NULL,
    title character varying(160) NOT NULL,
    location character varying(255),
    note text,
    scheduled_at timestamp(6) without time zone NOT NULL,
    duration_minutes integer NOT NULL DEFAULT 60,
    status character varying(20) NOT NULL DEFAULT 'PLANNED',
    created_by_user_id bigint,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT managed_appointments_pkey PRIMARY KEY (id),
    CONSTRAINT managed_appointments_status_check CHECK (((status)::text = ANY ((ARRAY[
        'PLANNED'::character varying,
        'CONFIRMED'::character varying,
        'CANCELLED'::character varying,
        'COMPLETED'::character varying
    ])::text[]))),
    CONSTRAINT managed_appointments_duration_check CHECK (duration_minutes BETWEEN 5 AND 1440),
    CONSTRAINT managed_appointments_link_fk FOREIGN KEY (managed_profile_link_id)
        REFERENCES public.managed_profile_links (id),
    CONSTRAINT managed_appointments_created_by_fk FOREIGN KEY (created_by_user_id)
        REFERENCES public.users (id)
);

COMMENT ON TABLE public.managed_appointments IS
    'Appointments scheduled on a managed profile by its authorized manager or owner.';

CREATE INDEX idx_managed_appointments_link_status
    ON public.managed_appointments (managed_profile_link_id, status, scheduled_at);

CREATE SEQUENCE IF NOT EXISTS public.managed_appointments_id_seq;
ALTER TABLE public.managed_appointments ALTER COLUMN id
    SET DEFAULT nextval('public.managed_appointments_id_seq');
ALTER SEQUENCE public.managed_appointments_id_seq OWNED BY public.managed_appointments.id;

-- ---------------------------------------------------------------------------
-- 3) notifications.type CHECK — grow with the action notifications.
-- ---------------------------------------------------------------------------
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
        'PARTNER_ACCOUNT_REJECTED'::character varying,
        'SUBSCRIPTION_ACTIVATED'::character varying,
        'SUBSCRIPTION_CHANGED'::character varying,
        'ROAD_MANAGER_REQUEST'::character varying,
        'ROAD_MANAGER_ACCEPTED'::character varying,
        'ROAD_MANAGER_DECLINED'::character varying,
        'ROAD_MANAGER_REVOKED'::character varying,
        'ROAD_MANAGER_PROFILE_UPDATED'::character varying,
        'ROAD_MANAGER_STATUS_UPDATED'::character varying,
        'ROAD_MANAGER_APPOINTMENT_CREATED'::character varying,
        'ROAD_MANAGER_APPOINTMENT_UPDATED'::character varying,
        'ROAD_MANAGER_APPOINTMENT_CANCELLED'::character varying,
        'ROAD_MANAGER_APPOINTMENT_CONFIRMED'::character varying,
        'ROAD_MANAGER_ANNOUNCEMENT'::character varying,
        'MESSAGE_ALLOWANCE_WARNING'::character varying,
        'MESSAGE_ALLOWANCE_REACHED'::character varying
    ])::text[])))
);

COMMIT;