-- V12__message_allowance.sql
-- Persistent, race-safe counter for the FREE message allowance (users without
-- qualifying subscription access get exactly 10 messages, enforced server-side).
-- The 'user_id' PK means exactly one row per user; the counter is bumped with a
-- single atomic 'ON CONFLICT ... +1 RETURNING' upsert so concurrent requests
-- cannot bypass the limit. A message is counted only when the surrounding
-- transaction (which also persists the message) commits.

CREATE TABLE IF NOT EXISTS message_allowance (
    user_id        BIGINT       NOT NULL PRIMARY KEY,
    messages_sent  INT          NOT NULL DEFAULT 0 CHECK (messages_sent >= 0),
    created_at     TIMESTAMP(6) NOT NULL DEFAULT now(),
    updated_at     TIMESTAMP(6) NOT NULL DEFAULT now()
);

COMMENT ON TABLE message_allowance IS
  'Per-user free-message usage counter. Pairs with the subscription tier check: '
  'free tier users are capped at 10 messages; qualifying subscriptions bypass this table.';