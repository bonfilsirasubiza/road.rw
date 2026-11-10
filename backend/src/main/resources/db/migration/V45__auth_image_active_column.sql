-- Canonicalise the auth-image enable flag on is_active, matching V42, the
-- other CMS entities and the repository queries. Older local runs of the
-- migration used "active", so preserve those values before the entity reads
-- is_active.

ALTER TABLE auth_images ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'auth_images'
          AND column_name = 'active'
    ) THEN
        EXECUTE 'UPDATE auth_images SET is_active = active WHERE active IS NOT NULL';
    END IF;
END $$;
