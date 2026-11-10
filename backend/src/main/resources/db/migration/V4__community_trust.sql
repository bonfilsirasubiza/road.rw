-- V4: Community Trust — explainable, auditable grant/revoke of the
-- highest provider verification tier (COMMUNITY_TRUSTED).
-- Every grant or revoke records the admin who acted, their stated
-- reason, the scoring factors at the time, and the tier transition,
-- so the system is transparent and auditable.

BEGIN;

CREATE TABLE IF NOT EXISTS community_trust_events (
    id              BIGSERIAL PRIMARY KEY,
    target_user_id  BIGINT       NOT NULL,
    action          VARCHAR(30)  NOT NULL,
    admin_user_id   BIGINT       NOT NULL,
    reason          VARCHAR(1000) NOT NULL,
    factors_json    TEXT,
    previous_tier   VARCHAR(30),
    new_tier        VARCHAR(30),
    created_at      TIMESTAMP    NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_community_trust_events_target ON community_trust_events (target_user_id);
CREATE INDEX IF NOT EXISTS idx_community_trust_events_admin ON community_trust_events (admin_user_id);
CREATE INDEX IF NOT EXISTS idx_community_trust_events_action ON community_trust_events (action);

-- GDPR right-to-erasure marks accounts as DELETED (anonymized, retained for
-- referential integrity of financial records). Allow the new value in the DB.
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_user_status_check;
ALTER TABLE public.users ADD CONSTRAINT users_user_status_check CHECK (
    (((user_status)::text = ANY ((ARRAY[
        'ACTIVE'::character varying,
        'PENDING'::character varying,
        'SUSPENDED'::character varying,
        'BANNED'::character varying,
        'DELETED'::character varying
    ])::text[])))
);

COMMIT;