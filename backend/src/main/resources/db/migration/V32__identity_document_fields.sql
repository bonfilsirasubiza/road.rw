-- Identity document capture at onboarding (Feature 3).
-- `identity_card_number` already exists (V18). Add the surrounding fields so the
-- isolated identity step can record the document type, its expiry and a private
-- reference to the uploaded scan. The scan lives under /uploads/identity and is
-- never exposed on the public profile.
ALTER TABLE users ADD COLUMN IF NOT EXISTS identity_card_type    varchar(40);
ALTER TABLE users ADD COLUMN IF NOT EXISTS identity_card_expiry  date;
ALTER TABLE users ADD COLUMN IF NOT EXISTS identity_card_doc_url varchar(500);
