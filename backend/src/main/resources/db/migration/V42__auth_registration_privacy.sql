-- V42: authentication slideshow, identity document hardening and paid photo privacy.
-- Additive only: every object is created/added with IF NOT EXISTS so the
-- migration is safe on databases where Hibernate has already created a column.

BEGIN;

CREATE TABLE IF NOT EXISTS auth_images (
    id            BIGSERIAL PRIMARY KEY,
    page          VARCHAR(20),
    image_url     VARCHAR(512) NOT NULL,
    image_alt     VARCHAR(255) NOT NULL DEFAULT '',
    badge         VARCHAR(120),
    quote         TEXT,
    quote_author  VARCHAR(255),
    caption       VARCHAR(255),
    sort_order    INTEGER NOT NULL DEFAULT 0,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    deleted_at    TIMESTAMP,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_by    BIGINT
);

-- The entity was authored before this migration file, so accept both column
-- names when the table was already created by an earlier local run.
ALTER TABLE auth_images ADD COLUMN IF NOT EXISTS page VARCHAR(20);
ALTER TABLE auth_images ADD COLUMN IF NOT EXISTS caption VARCHAR(255);
ALTER TABLE auth_images ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE auth_images ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_auth_images_active_sort
    ON auth_images (is_active, sort_order, id);

-- Seed the login/register slideshow only when the table is still empty, so a
-- later admin re-order/edit is never overwritten by a redeploy.
INSERT INTO auth_images (image_url, image_alt, badge, quote, quote_author, sort_order, is_active)
SELECT v.image_url, v.image_alt, v.badge, v.quote, v.quote_author, v.sort_order, TRUE
FROM (VALUES
    ('/assets/images/1543269865-cbf427effbad.jpg', 'Two friends laughing together',
     'Welcome back', 'The people you matched, the messages you shared, the moments you planned - all waiting where you left off.',
     'Pick up right where you left off', 0),
    ('/assets/images/1529156069898-49953e39b3ac.jpg', 'A group of friends celebrating',
     'Your people are here', 'Real people. Real cultures. A community that keeps growing across borders.',
     'Discover, match and meet - all in one place', 1),
    ('/assets/images/1493804714600-6edb1cd93080.jpg', 'Friends having coffee together',
     'Still protected', 'Every conversation stays encrypted and every account verified. You are in safe hands.',
     'Moderated community - secure messaging - verified members', 2)
) AS v(image_url, image_alt, badge, quote, quote_author, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM auth_images);

ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_hidden BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_hidden_paid BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_hidden_paid_at TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_hidden_fee_rwf BIGINT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_hidden_payment_ref VARCHAR(80);

CREATE INDEX IF NOT EXISTS idx_users_photo_hidden ON users (photo_hidden, photo_hidden_paid);

INSERT INTO site_settings (setting_key, value, value_type, group_name, updated_at)
SELECT 'photo_hide_fee', '2000', 'NUMBER', 'FINANCE', NOW()
WHERE NOT EXISTS (SELECT 1 FROM site_settings WHERE setting_key = 'photo_hide_fee');

COMMIT;
