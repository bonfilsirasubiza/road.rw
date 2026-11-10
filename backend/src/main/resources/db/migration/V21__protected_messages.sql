-- V21: per-message protected flag
--
-- A member can mark a single chat message as "protected" so the recipient has
-- to deliberately reveal it. There was no column for this at all: the only
-- screenshot handling in the product was a client-side blur that blurred the
-- whole page on a visibility change, which protected nothing and hid messages
-- the reader was entitled to see.
--
-- The flag is stored per message rather than per connection because protection
-- is a property of the content ("this sentence is sensitive"), not of the
-- thread. It rides on the message row so it survives edit/delete and so the
-- WebSocket broadcast and the REST read path report the same value.
--
-- Default false: every existing message keeps behaving exactly as before, so
-- this is additive and needs no backfill.

BEGIN;

ALTER TABLE public.messages
    ADD COLUMN IF NOT EXISTS is_protected boolean NOT NULL DEFAULT false;

COMMIT;
