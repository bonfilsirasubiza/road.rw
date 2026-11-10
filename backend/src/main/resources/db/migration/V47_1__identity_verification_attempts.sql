-- Identity verification attempt tracking (additive only).
-- Tracks per-user verification attempts to enforce a 5-attempt lockout and
-- detect duplicate document numbers. Never drops or renames existing columns.
--
-- NOTE: verification_attempts is already created by V43 (admin portal) with a
-- different set of OCR-verification columns. This migration must therefore add
-- the identity-attempt columns to the existing table rather than recreate it.

ALTER TABLE verification_attempts
    ADD COLUMN IF NOT EXISTS channel           VARCHAR(20) DEFAULT 'ID',
    ADD COLUMN IF NOT EXISTS id_number_hash    VARCHAR(64),
    ADD COLUMN IF NOT EXISTS id_number_last4   VARCHAR(4),
    ADD COLUMN IF NOT EXISTS status            VARCHAR(20) DEFAULT 'PENDING';

CREATE INDEX IF NOT EXISTS idx_verification_attempts_user
    ON verification_attempts (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_verification_attempts_hash
    ON verification_attempts (id_number_hash, created_at DESC);

-- Duplicate-detection guard: the same document number may not be used by more
-- than one user. One row per distinct (hash, channel) that has been seen.
CREATE TABLE IF NOT EXISTS verification_document_registry (
    id                  BIGSERIAL PRIMARY KEY,
    id_number_hash      VARCHAR(64)   NOT NULL,
    channel             VARCHAR(20)   NOT NULL DEFAULT 'ID',
    first_user_id       BIGINT        NOT NULL,
    first_seen_at       TIMESTAMP     NOT NULL DEFAULT now(),
    CONSTRAINT uq_verification_document UNIQUE (id_number_hash, channel),
    CONSTRAINT fk_verification_document_user FOREIGN KEY (first_user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_verification_document_hash
    ON verification_document_registry (id_number_hash);
