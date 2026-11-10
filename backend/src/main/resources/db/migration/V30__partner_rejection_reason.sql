-- Partner application review: record why an application was rejected so the
-- applicant can see the reason in their portal and re-apply with corrections.
-- Cleared when an application is later approved.
ALTER TABLE provider_profiles ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE organizations   ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
