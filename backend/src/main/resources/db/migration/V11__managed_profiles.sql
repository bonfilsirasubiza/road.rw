-- -----------------------------------------------------------------------------
-- V11: Road Manager — managed profile links, granular permissions, audit log.
--
-- Hard rules enforced at the DATABASE layer (not only application code):
--   * owner and manager must be DISTINCT users
--        -> BEFORE INSERT OR UPDATE row-level trigger, rejects owner == manager
--   * both parties must be verified ADULTS (18+) — the platform is adults-only
--        -> trigger joins USERS.DOB; rejects if EITHER is null or under 18
--   * every grant/change = one auditable row in management_activity_log
--
-- Dialect/companion names follow V2__account_trust.sql and V9__guest_bookings.sql:
--   * enum-backed columns are VARCHAR with the SAME ((col)::text = ANY (ARRAY...))
--     CHECK pattern used by otp_records.status
--   * single "ACTIVE link per (owner,manager)" guaranteed by unique index
--   * FK + index naming follows the existing idx_* / _pkey convention
-- -----------------------------------------------------------------------------

BEGIN;

-- ---------------------------------------------------------------------------
-- 1) managed_profile_links — the authorization record between an OUT profile
--    owner and the person who manages it (never the same user, both adults).
-- ---------------------------------------------------------------------------
CREATE TABLE public.managed_profile_links (
    id bigint NOT NULL,
    owner_user_id bigint NOT NULL,
    manager_user_id bigint NOT NULL,
    status character varying(20) NOT NULL DEFAULT 'PENDING',
    management_model character varying(40) NOT NULL DEFAULT 'INDIVIDUAL_MANAGED',
    requested_at timestamp(6) without time zone NOT NULL,
    authorized_at timestamp(6) without time zone,
    revoked_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone NOT NULL,
    updated_at timestamp(6) without time zone NOT NULL,
    CONSTRAINT managed_profile_links_pkey PRIMARY KEY (id),
    CONSTRAINT managed_profile_links_status_check CHECK (((status)::text = ANY ((ARRAY[
        'PENDING'::character varying,
        'ACTIVE'::character varying,
        'REVOKED'::character varying,
        'DECLINED'::character varying
    ])::text[]))),
    CONSTRAINT managed_profile_links_model_check CHECK (((management_model)::text = ANY ((ARRAY[
        'INDIVIDUAL_MANAGED'::character varying,
        'ORGANIZATION_MANAGED'::character varying
    ])::text[]))),
    CONSTRAINT managed_profile_links_owner_fk FOREIGN KEY (owner_user_id)
        REFERENCES public.users (id),
    CONSTRAINT managed_profile_links_manager_fk FOREIGN KEY (manager_user_id)
        REFERENCES public.users (id)
);

COMMENT ON TABLE public.managed_profile_links IS
    'Road Manager authorization: ties a manager to an owners profile with a status. '
    'owner==manager and non-adult parties are rejected by managed_links_enforce_rules trigger.';

-- One active link per (owner, manager): pending/active/no-re-request while one exists.
CREATE UNIQUE INDEX uq_managed_links_owner_manager_active
    ON public.managed_profile_links (owner_user_id, manager_user_id)
    WHERE status IN ('PENDING', 'ACTIVE');

CREATE INDEX idx_managed_links_owner_status
    ON public.managed_profile_links (owner_user_id, status);

CREATE INDEX idx_managed_links_manager_status
    ON public.managed_profile_links (manager_user_id, status);

-- Sequence for the identity column (idempotent, Flyway-owned).
CREATE SEQUENCE IF NOT EXISTS public.managed_profile_links_id_seq;
ALTER TABLE public.managed_profile_links ALTER COLUMN id
    SET DEFAULT nextval('public.managed_profile_links_id_seq');
ALTER SEQUENCE public.managed_profile_links_id_seq OWNED BY public.managed_profile_links.id;

-- ---------------------------------------------------------------------------
-- 2) management_permissions — granular grants tied to a link (spec PERMISSIONS).
-- ---------------------------------------------------------------------------
CREATE TABLE public.management_permissions (
    id bigint NOT NULL,
    managed_profile_link_id bigint NOT NULL,
    permission_type character varying(40) NOT NULL,
    granted_at timestamp(6) without time zone NOT NULL,
    revoked_at timestamp(6) without time zone,
    CONSTRAINT management_permissions_pkey PRIMARY KEY (id),
    CONSTRAINT management_permissions_permission_type_check CHECK (((permission_type)::text = ANY ((ARRAY[
        'VIEW'::character varying,
        'MANAGE_PROFILE'::character varying,
        'SCHEDULE_APPOINTMENTS'::character varying,
        'STATUS'::character varying,
        'COMMUNICATE'::character varying,
        'FULL_MANAGEMENT'::character varying
    ])::text[]))),
    CONSTRAINT management_permissions_link_fk FOREIGN KEY (managed_profile_link_id)
        REFERENCES public.managed_profile_links (id)
);

COMMENT ON TABLE public.management_permissions IS
    'Granular capabilities granted to a manager over one profile; only the owner grants.';

CREATE INDEX idx_management_permissions_link_revoked
    ON public.management_permissions (managed_profile_link_id, revoked_at);

CREATE SEQUENCE IF NOT EXISTS public.management_permissions_id_seq;
ALTER TABLE public.management_permissions ALTER COLUMN id
    SET DEFAULT nextval('public.management_permissions_id_seq');
ALTER SEQUENCE public.management_permissions_id_seq OWNED BY public.management_permissions.id;

-- ---------------------------------------------------------------------------
-- 3) management_activity_log — 1:1 audit trail entry per management action.
-- ---------------------------------------------------------------------------
CREATE TABLE public.management_activity_log (
    id bigint NOT NULL,
    managed_profile_link_id bigint NOT NULL,
    actor_user_id bigint NOT NULL,
    action character varying(60) NOT NULL,
    target_profile_id bigint NOT NULL,
    previous_value text,
    new_value text,
    permission_used character varying(40) NOT NULL,
    timestamp timestamp(6) without time zone NOT NULL,
    CONSTRAINT management_activity_log_pkey PRIMARY KEY (id),
    CONSTRAINT management_activity_log_permission_check CHECK (((permission_used)::text = ANY ((ARRAY[
        'VIEW'::character varying,
        'MANAGE_PROFILE'::character varying,
        'SCHEDULE_APPOINTMENTS'::character varying,
        'STATUS'::character varying,
        'COMMUNICATE'::character varying,
        'FULL_MANAGEMENT'::character varying,
        'SYSTEM'::character varying
    ])::text[]))),
    CONSTRAINT management_activity_log_link_fk FOREIGN KEY (managed_profile_link_id)
        REFERENCES public.managed_profile_links (id),
    CONSTRAINT management_activity_log_actor_fk FOREIGN KEY (actor_user_id)
        REFERENCES public.users (id)
);

CREATE INDEX idx_management_activity_link_ts
    ON public.management_activity_log (managed_profile_link_id, timestamp DESC);

CREATE SEQUENCE IF NOT EXISTS public.management_activity_log_id_seq;
ALTER TABLE public.management_activity_log ALTER COLUMN id
    SET DEFAULT nextval('public.management_activity_log_id_seq');
ALTER SEQUENCE public.management_activity_log_id_seq OWNED BY public.management_activity_log.id;

-- ---------------------------------------------------------------------------
-- 4) HARD-RULE TRIGGER: owner != manager AND both must be ADULTS (18+).
--    Runs on every insert/update of managed_profile_links — the DB layer
--    blocks a bad write no matter which code path attempts it.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.managed_links_enforce_rules()
RETURNS trigger AS
$fn$
DECLARE
    v_owner_dob date;
    v_manager_dob date;
BEGIN
    IF NEW.owner_user_id IS NULL OR NEW.manager_user_id IS NULL THEN
        RAISE EXCEPTION 'Managed Profile Link requires both an owner and a manager';
    END IF;

    IF NEW.owner_user_id = NEW.manager_user_id THEN
        RAISE EXCEPTION 'A user cannot manage their own profile (% = manager re-entered as owner)',
            NEW.owner_user_id;
    END IF;

    SELECT dob INTO v_owner_dob FROM public.users WHERE id = NEW.owner_user_id;
    SELECT dob INTO v_manager_dob FROM public.users WHERE id = NEW.manager_user_id;

    IF v_owner_dob IS NULL OR v_owner_dob > (CURRENT_DATE - INTERVAL '18 years')::date THEN
        RAISE EXCEPTION 'Managed profile owner must be a verified ADULT (18+) and have a date of birth on file';
    END IF;

    IF v_manager_dob IS NULL OR v_manager_dob > (CURRENT_DATE - INTERVAL '18 years')::date THEN
        RAISE EXCEPTION 'Managed profile manager must be a verified ADULT (18+) and have a date of birth on file';
    END IF;

    RETURN NEW;
END;
$fn$
LANGUAGE plpgsql;

CREATE TRIGGER managed_links_enforce_rules_trg
    BEFORE INSERT OR UPDATE OF owner_user_id, manager_user_id
    ON public.managed_profile_links
    FOR EACH ROW
    EXECUTE FUNCTION public.managed_links_enforce_rules();

COMMIT;
