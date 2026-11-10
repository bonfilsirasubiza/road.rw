-- Section 2.1 — Provider application & admin approval pipeline.
-- The spec requires the partner-application pending state to be named
-- PENDING_ADMIN_REVIEW (it is a review queue for admins, not a verification
-- step). Rename the stored value on both partner tables and rebuild the CHECK
-- constraints to match the Java enums (ProviderStatus / OrganizationStatus).

-- ---- provider_profiles -----------------------------------------------------
ALTER TABLE public.provider_profiles
    DROP CONSTRAINT IF EXISTS provider_profiles_status_check;

UPDATE public.provider_profiles
   SET status = 'PENDING_ADMIN_REVIEW'
 WHERE status = 'PENDING_VERIFICATION';

ALTER TABLE public.provider_profiles
    ADD CONSTRAINT provider_profiles_status_check CHECK (((status)::text = ANY (
        (ARRAY['PENDING_ADMIN_REVIEW'::character varying,
               'ACTIVE'::character varying,
               'SUSPENDED'::character varying,
               'REJECTED'::character varying])::text[])));

-- ---- organizations ---------------------------------------------------------
ALTER TABLE public.organizations
    DROP CONSTRAINT IF EXISTS organizations_status_check;

UPDATE public.organizations
   SET status = 'PENDING_ADMIN_REVIEW'
 WHERE status = 'PENDING_VERIFICATION';

ALTER TABLE public.organizations
    ADD CONSTRAINT organizations_status_check CHECK (((status)::text = ANY (
        (ARRAY['PENDING_ADMIN_REVIEW'::character varying,
               'ACTIVE'::character varying,
               'SUSPENDED'::character varying,
               'REJECTED'::character varying])::text[])));
