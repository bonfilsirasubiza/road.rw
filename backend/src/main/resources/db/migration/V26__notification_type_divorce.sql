-- V26: allow the three DIVORCE_* notification types
--
-- DivorceService notifies both members three times: when a request is raised,
-- when it is cancelled, and when the connection actually ends (by the
-- respondent accepting or by the deadline passing). NotificationType carries
-- those values and NotificationService.defaultActionUrl already routes them to
-- the Connections screen, but V19's notifications_type_check never listed
-- them, so the very first DIVORCE_REQUESTED insert failed with a CHECK
-- violation and the initiate endpoint returned 500.
--
-- The full enum is restated here in enum order so this migration is self
-- contained. V19 is already applied to shared databases, so it must not be
-- edited; widen forward instead.
--
-- Every statement is idempotent.

BEGIN;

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
        'WALLET_WITHDRAWAL_REJECTED'::character varying,
        'WALLET_WITHDRAWAL_PAID'::character varying,
        'DIVORCE_REQUESTED'::character varying,
        'DIVORCE_CANCELLED'::character varying,
        'DIVORCE_COMPLETED'::character varying
    ])::text[]))
);

COMMIT;
