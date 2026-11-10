-- V51 (rewritten to PostgreSQL): Super-Admin configurable settings.
CREATE TABLE IF NOT EXISTS settings (
    id          BIGSERIAL PRIMARY KEY,
    key         VARCHAR(100) NOT NULL UNIQUE,
    value       TEXT,
    description VARCHAR(255),
    is_public   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO settings (key, value, description, is_public) VALUES
    ('daily_price_frw',              '1000',     'Daily pass price in FRW', TRUE),
    ('monthly_price_frw',            '15000',    'Monthly pass price in FRW (PLACEHOLDER - confirm)', TRUE),
    ('platinum_price_frw',           '90000',    'Platinum tier price in FRW', TRUE),
    ('wealth_level_1_lower',         '70000',    'Wealth level 1 lower bound (FRW)', FALSE),
    ('wealth_level_1_upper',         '89999',    'Wealth level 1 upper bound (FRW)', FALSE),
    ('wealth_level_2_lower',         '90000',    'Wealth level 2 lower bound (FRW)', FALSE),
    ('wealth_level_2_upper',         '120000',   'Wealth level 2 upper bound (FRW, inclusive)', FALSE),
    ('wealth_level_3_lower',         '120001',   'Wealth level 3 lower bound (FRW, exclusive)', FALSE),
    ('wealth_level_3_upper',         '99999999', 'Wealth level 3 upper bound (FRW)', FALSE),
    ('tick_metric',                  'given',    'Tick metric: given|received', FALSE),
    ('generous_threshold',           '100',      'Engagement actions to trigger Generous tick', FALSE),
    ('gentleman_threshold',          '150',      'Follows to trigger Gentleman tick', FALSE),
    ('friend_threshold',             '10',       'Follows to trigger Friend tick (chat context)', FALSE),
    ('story_default_duration_days',  '1',        'Default free story duration in days', TRUE),
    ('story_max_duration_days_free', '1',        'Maximum free story duration in days', TRUE),
    ('story_max_duration_days_paid', '30',       'Maximum paid story duration in days', TRUE),
    ('story_music_allowed',          'true',     'Whether users can add music to stories', TRUE),
    ('road_manager_enabled',         'true',     'Road Manager programme switch', FALSE)
ON CONFLICT (key) DO NOTHING;
