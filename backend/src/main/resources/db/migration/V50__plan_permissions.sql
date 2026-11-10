-- V50 (rewritten to PostgreSQL): per-plan story/feature permission matrix.
CREATE TABLE IF NOT EXISTS plan_permissions (
    id         BIGSERIAL PRIMARY KEY,
    plan_id    BIGINT       NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    key        VARCHAR(60)  NOT NULL,
    value      VARCHAR(120) NOT NULL DEFAULT '0',
    is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_plan_permission UNIQUE (plan_id, key)
);

CREATE INDEX IF NOT EXISTS idx_plan_permissions_plan ON plan_permissions (plan_id);

INSERT INTO plan_permissions (plan_id, key, value, is_active)
SELECT p.id, v.key, v.value, TRUE
FROM plans p
CROSS JOIN (VALUES
    ('max_stories_per_day',      '1'),
    ('max_story_duration_days',  '1'),
    ('max_video_length_seconds', '30'),
    ('music_allowed',            'false'),
    ('view_limit',               'public'),
    ('replies_allowed',          'false'),
    ('highlights_allowed',       'false')
) AS v(key, value)
WHERE p.kind = 'daily'
ON CONFLICT (plan_id, key) DO NOTHING;

INSERT INTO plan_permissions (plan_id, key, value, is_active)
SELECT p.id, v.key, v.value, TRUE
FROM plans p
CROSS JOIN (VALUES
    ('max_stories_per_day',      '30'),
    ('max_story_duration_days',  '30'),
    ('max_video_length_seconds', '90'),
    ('music_allowed',            'true'),
    ('view_limit',               'public'),
    ('replies_allowed',          'true'),
    ('highlights_allowed',       'true')
) AS v(key, value)
WHERE p.kind = 'monthly'
ON CONFLICT (plan_id, key) DO NOTHING;

INSERT INTO plan_permissions (plan_id, key, value, is_active)
SELECT p.id, v.key, v.value, TRUE
FROM plans p
CROSS JOIN (VALUES
    ('max_stories_per_day',      '999'),
    ('max_story_duration_days',  '365'),
    ('max_video_length_seconds', '600'),
    ('music_allowed',            'true'),
    ('view_limit',               'connections'),
    ('replies_allowed',          'true'),
    ('highlights_allowed',       'true')
) AS v(key, value)
WHERE p.kind = 'platinum'
ON CONFLICT (plan_id, key) DO NOTHING;
