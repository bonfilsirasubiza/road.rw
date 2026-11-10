-- V19: allow WALLET_WITHDRAWAL_PAID in notifications.type
--
-- NotificationType has carried WALLET_WITHDRAWAL_PAID since the rewards work
-- landed, and NotificationService.defaultActionUrl already routes it to the
-- wallet screen, but V17's notifications_type_check only listed REQUESTED,
-- APPROVED and REJECTED. Nothing emits PAID yet, so this is latent rather than
-- live: the first admin action that marks a withdrawal paid would fail with a
-- CHECK violation instead of notifying the member.
--
-- The full enum is restated here in enum order so this migration is self
-- contained. V17 is already applied to shared databases, so it must not be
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
        'WALLET_WITHDRAWAL_PAID'::character varying
    ])::text[]))
);

COMMIT;
