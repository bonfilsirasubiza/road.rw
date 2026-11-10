-- V5: Event Sponsorship — allow Organizations to sponsor Road Events
-- with tiered levels (TITLE, PRESENTING, SUPPORTING, COMMUNITY).
-- Sponsor reference is nullable; events without a sponsor are community events.

BEGIN;

-- Add sponsor_id (FK to organizations.id) and sponsor_level to road_events
ALTER TABLE IF EXISTS public.road_events
    ADD COLUMN IF NOT EXISTS sponsor_id BIGINT;

ALTER TABLE IF EXISTS public.road_events
    ADD COLUMN IF NOT EXISTS sponsor_level VARCHAR(20);

-- Add FK constraint to organizations
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_road_events_sponsor'
    ) THEN
        ALTER TABLE public.road_events
            ADD CONSTRAINT fk_road_events_sponsor
            FOREIGN KEY (sponsor_id) REFERENCES public.organizations (id)
            ON DELETE SET NULL;
    END IF;
END $$;

-- Index for sponsor lookups
CREATE INDEX IF NOT EXISTS idx_road_events_sponsor ON road_events (sponsor_id);

COMMIT;