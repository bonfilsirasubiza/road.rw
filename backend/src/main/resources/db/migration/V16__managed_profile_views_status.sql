-- V16: Road Manager professional platform — widen the allowed values.
--
--   * management_permissions.permission_type      += 'VIEW_ACTIVITY'
--       a discrete grant meaning "the manager may read the audit trail for
--       this authorization". Kept as a separate capability so audit
--       visibility is independent of profile editing.
--   * management_activity_log.permission_used     += 'VIEW_ACTIVITY'
--       the audit row for a VIEW_ACTIVITY-gated action records that permission.
--   * managed_profile_links.status                += 'CANCELLED', 'EXPIRED'
--       request lifecycle completeness (spec request states):
--         CANCELLED  — the requesting manager withdrew their pending request
--         EXPIRED    — a pending request left unanswered past the stale window

BEGIN;

ALTER TABLE public.management_permissions
    DROP CONSTRAINT IF EXISTS management_permissions_permission_type_check;

ALTER TABLE public.management_permissions ADD CONSTRAINT management_permissions_permission_type_check CHECK (
    (((permission_type)::text = ANY ((ARRAY[
        'VIEW'::character varying,
        'MANAGE_PROFILE'::character varying,
        'SCHEDULE_APPOINTMENTS'::character varying,
        'STATUS'::character varying,
        'COMMUNICATE'::character varying,
        'VIEW_ACTIVITY'::character varying,
        'FULL_MANAGEMENT'::character varying
    ])::text[])))
);

ALTER TABLE public.management_activity_log
    DROP CONSTRAINT IF EXISTS management_activity_log_permission_check;

ALTER TABLE public.management_activity_log ADD CONSTRAINT management_activity_log_permission_check CHECK (
    (((permission_used)::text = ANY ((ARRAY[
        'VIEW'::character varying,
        'MANAGE_PROFILE'::character varying,
        'SCHEDULE_APPOINTMENTS'::character varying,
        'STATUS'::character varying,
        'COMMUNICATE'::character varying,
        'VIEW_ACTIVITY'::character varying,
        'FULL_MANAGEMENT'::character varying,
        'SYSTEM'::character varying
    ])::text[])))
);

ALTER TABLE public.managed_profile_links
    DROP CONSTRAINT IF EXISTS managed_profile_links_status_check;

ALTER TABLE public.managed_profile_links ADD CONSTRAINT managed_profile_links_status_check CHECK (
    (((status)::text = ANY ((ARRAY[
        'PENDING'::character varying,
        'ACTIVE'::character varying,
        'REVOKED'::character varying,
        'DECLINED'::character varying,
        'CANCELLED'::character varying,
        'EXPIRED'::character varying
    ])::text[])))
);

-- ---------------------------------------------------------------------------
-- 4) notifications.type CHECK — grow with the withdrawn-request notification
--    (mirrors the V14 array exactly, plus the new value).
-- ---------------------------------------------------------------------------
ALTER TABLE public.notifications
    DROP CONSTRAINT IF EXISTS notifications_type_check;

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
        'MESSAGE_ALLOWANCE_REACHED'::character varying
    ])::text[])))
);

COMMIT;