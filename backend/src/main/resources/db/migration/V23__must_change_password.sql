-- Forced password change for accounts a Road Manager created.
--
-- `addPersonToManage` mints a random temporary password and emails it. That
-- password is a bearer secret: it travels in plaintext through the mail
-- provider, so it cannot be allowed to remain the member's password. This flag
-- makes the account usable but provisional until the holder picks their own.
--
-- Defaults to false so every existing account is unaffected.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

-- The login response reads this on every sign-in, so index the hot path. Partial,
-- because the overwhelming majority of rows are false and unindexed by intent.
CREATE INDEX IF NOT EXISTS idx_users_must_change_password
    ON users (must_change_password)
    WHERE must_change_password = TRUE;