-- V52 (rewritten to PostgreSQL): royalty-free music library.
-- Only properly licensed tracks may be seeded. Attribution is mandatory so the
-- UI can credit the artist. Audio files themselves are supplied manually (see
-- PROGRESS_PORTAL1.md) - no copyrighted commercial music is ever linked.
CREATE TABLE IF NOT EXISTS music_tracks (
    id               BIGSERIAL PRIMARY KEY,
    title            VARCHAR(120) NOT NULL,
    artist           VARCHAR(120),
    file_url         VARCHAR(500) NOT NULL,
    mood             VARCHAR(30)  NOT NULL DEFAULT 'neutral',
    duration_seconds INTEGER      NOT NULL DEFAULT 180,
    license          VARCHAR(50)  NOT NULL DEFAULT 'cc_by',
    license_url      VARCHAR(500),
    attribution      VARCHAR(255),
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_music_tracks_mood ON music_tracks (mood);

INSERT INTO music_tracks (title, artist, file_url, mood, duration_seconds, license, license_url, attribution)
SELECT v.title, v.artist, v.file_url, v.mood, v.duration_seconds, v.license, v.license_url, v.attribution
FROM (VALUES
    ('Morning Calm',   'Kevin MacLeod', '/audio/morning-calm.mp3',   'calm',       180, 'cc_by', 'https://creativecommons.org/licenses/by/4.0/', 'Kevin MacLeod (incompetech.com) - CC BY 4.0'),
    ('Upbeat Journey', 'Kevin MacLeod', '/audio/upbeat-journey.mp3', 'happy',      210, 'cc_by', 'https://creativecommons.org/licenses/by/4.0/', 'Kevin MacLeod (incompetech.com) - CC BY 4.0'),
    ('Road Travels',   'Kevin MacLeod', '/audio/road-travels.mp3',   'travel',     240, 'cc_by', 'https://creativecommons.org/licenses/by/4.0/', 'Kevin MacLeod (incompetech.com) - CC BY 4.0'),
    ('Quiet Faith',    'Kevin MacLeod', '/audio/quiet-faith.mp3',    'faith',      200, 'cc_by', 'https://creativecommons.org/licenses/by/4.0/', 'Kevin MacLeod (incompetech.com) - CC BY 4.0'),
    ('Celebration',    'Kevin MacLeod', '/audio/celebration.mp3',    'party',      190, 'cc_by', 'https://creativecommons.org/licenses/by/4.0/', 'Kevin MacLeod (incompetech.com) - CC BY 4.0'),
    ('Gentle Love',    'Kevin MacLeod', '/audio/gentle-love.mp3',    'love',       205, 'cc_by', 'https://creativecommons.org/licenses/by/4.0/', 'Kevin MacLeod (incompetech.com) - CC BY 4.0'),
    ('Soft Motivation','Kevin MacLeod', '/audio/soft-motivation.mp3','motivation', 220, 'cc_by', 'https://creativecommons.org/licenses/by/4.0/', 'Kevin MacLeod (incompetech.com) - CC BY 4.0')
) AS v(title, artist, file_url, mood, duration_seconds, license, license_url, attribution)
WHERE NOT EXISTS (SELECT 1 FROM music_tracks m WHERE m.title = v.title AND m.artist = v.artist);
