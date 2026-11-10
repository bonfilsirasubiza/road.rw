-- V41: Individual Portal mega expansion (additive only)
-- Wallets/ledger, City Hubs, Rewards tiers/points, Catalogue cards/Card Pass,
-- Passport, Advertisements, Reports/Safety, Currencies expansion

-- Expand currencies
CREATE TABLE IF NOT EXISTS currencies (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(3) NOT NULL UNIQUE,
  symbol VARCHAR(10) NOT NULL,
  name VARCHAR(80) NOT NULL,
  decimals INTEGER NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO currencies (code, symbol, name, decimals, enabled, sort_order) VALUES
  ('RWF', 'FRW', 'Rwandan Franc', 0, TRUE, 1),
  ('USD', '$', 'US Dollar', 2, TRUE, 2),
  ('EUR', '€', 'Euro', 2, TRUE, 3)
ON CONFLICT (code) DO NOTHING;

-- Wallets (one per user)
CREATE TABLE IF NOT EXISTS wallets (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id),
  balance_minor BIGINT NOT NULL DEFAULT 0 CHECK (balance_minor >= 0),
  points_balance BIGINT NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  hold_minor BIGINT NOT NULL DEFAULT 0 CHECK (hold_minor >= 0),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id BIGSERIAL PRIMARY KEY,
  wallet_id BIGINT NOT NULL REFERENCES wallets(id),
  user_id BIGINT NOT NULL REFERENCES users(id),
  type VARCHAR(40) NOT NULL,
  direction VARCHAR(10) NOT NULL,
  amount_minor BIGINT NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'RWF',
  balance_after_minor BIGINT,
  reference_type VARCHAR(40),
  reference_id BIGINT,
  idempotency_key VARCHAR(80),
  status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
  description TEXT,
  metadata JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_wallet_tx_idem UNIQUE (idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_wallet_tx_user ON wallet_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_wallet ON wallet_transactions(wallet_id, created_at DESC);

-- City Hubs
CREATE TABLE IF NOT EXISTS city_hubs (
  id BIGSERIAL PRIMARY KEY,
  city_name VARCHAR(120) NOT NULL,
  country_code VARCHAR(2),
  country_name VARCHAR(80),
  slug VARCHAR(160) NOT NULL UNIQUE,
  cover_image_url TEXT,
  cover_image_key VARCHAR(255),
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  experiences_count INTEGER NOT NULL DEFAULT 0,
  businesses_count INTEGER NOT NULL DEFAULT 0,
  events_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS city_hub_items (
  id BIGSERIAL PRIMARY KEY,
  hub_id BIGINT NOT NULL REFERENCES city_hubs(id) ON DELETE CASCADE,
  item_type VARCHAR(20) NOT NULL, -- EXPERIENCE|BUSINESS|EVENT
  item_id BIGINT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_city_hub_item UNIQUE (hub_id, item_type, item_id)
);

-- Reward tiers
CREATE TABLE IF NOT EXISTS reward_tiers (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE,
  code VARCHAR(40) NOT NULL UNIQUE,
  level INTEGER NOT NULL,
  points_required BIGINT NOT NULL DEFAULT 0,
  badge_image_url TEXT,
  badge_svg TEXT,
  color_hex VARCHAR(10),
  benefits_json JSONB,
  sort_order INTEGER NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO reward_tiers (name, code, level, points_required, sort_order) VALUES
  ('Rookie', 'ROOKIE', 1, 0, 1),
  ('Explorer', 'EXPLORER', 2, 500, 2),
  ('Adventurer', 'ADVENTURER', 3, 2000, 3),
  ('Champion', 'CHAMPION', 4, 5000, 4),
  ('Road Star', 'ROAD_STAR', 5, 10000, 5)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS point_rules (
  id BIGSERIAL PRIMARY KEY,
  action_code VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  multiplier DECIMAL(6,2) NOT NULL DEFAULT 1.0,
  daily_cap INTEGER,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO point_rules (action_code, name, points, description) VALUES
  ('BOOKING_COMPLETED', 'Complete a booking', 50, 'Earn points when booking is completed'),
  ('CARD_SENT', 'Send a greeting card', 10, 'Earn points when sending a card'),
  ('PROFILE_COMPLETED', 'Complete profile', 100, 'One-time profile completion'),
  ('REFERRAL_SIGNUP', 'Referral signup', 200, 'When referred user signs up'),
  ('DAILY_CHECKIN', 'Daily check-in', 5, 'Daily login/check-in')
ON CONFLICT (action_code) DO NOTHING;

CREATE TABLE IF NOT EXISTS tier_benefits (
  id BIGSERIAL PRIMARY KEY,
  tier_id BIGINT NOT NULL REFERENCES reward_tiers(id) ON DELETE CASCADE,
  benefit_key VARCHAR(60) NOT NULL,
  benefit_value JSONB,
  description TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_tier_benefit UNIQUE (tier_id, benefit_key)
);

-- Points transactions
CREATE TABLE IF NOT EXISTS points_transactions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL,
  balance_after BIGINT,
  type VARCHAR(40) NOT NULL,
  action_code VARCHAR(60),
  reference_type VARCHAR(40),
  reference_id BIGINT,
  description TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_points_tx_user ON points_transactions(user_id, created_at DESC);

-- Catalogue cards
CREATE TABLE IF NOT EXISTS catalogue_cards (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(140) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  occasion VARCHAR(60),
  image_url TEXT,
  image_key VARCHAR(255),
  price_points INTEGER DEFAULT 0,
  price_frw BIGINT DEFAULT 0,
  sender_points INTEGER NOT NULL DEFAULT 10,
  premium BOOLEAN NOT NULL DEFAULT FALSE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO catalogue_cards (title, slug, occasion, sender_points, sort_order) VALUES
  ('Birthday Wishes', 'birthday-wishes', 'BIRTHDAY', 15, 1),
  ('Happy New Month', 'happy-new-month', 'NEW_MONTH', 10, 2),
  ('Happy New Year', 'happy-new-year', 'NEW_YEAR', 15, 3),
  ('Christmas Cheer', 'christmas-cheer', 'CHRISTMAS', 15, 4),
  ('Eid Mubarak', 'eid-mubarak', 'EID', 15, 5),
  ('Valentines Love', 'valentines-love', 'VALENTINES', 15, 6),
  ('Anniversary', 'anniversary', 'ANNIVERSARY', 12, 7),
  ('Congratulations', 'congratulations', 'CONGRATULATIONS', 12, 8),
  ('Thank You', 'thank-you', 'THANK_YOU', 10, 9),
  ('Get Well Soon', 'get-well-soon', 'GET_WELL_SOON', 10, 10),
  ('Good Morning', 'good-morning', 'GOOD_MORNING', 8, 11),
  ('Graduation', 'graduation', 'GRADUATION', 15, 12),
  ('Mothers Day', 'mothers-day', 'MOTHERS_DAY', 15, 13),
  ('Fathers Day', 'fathers-day', 'FATHERS_DAY', 15, 14),
  ('Encouragement', 'encouragement', 'ENCOURAGEMENT', 10, 15)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS card_pass_plans (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  plan_key VARCHAR(40) NOT NULL UNIQUE,
  interval_type VARCHAR(10) NOT NULL, -- DAILY|MONTHLY
  price_frw BIGINT NOT NULL DEFAULT 0,
  benefits_json JSONB,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO card_pass_plans (name, plan_key, interval_type, price_frw, benefits_json) VALUES
  ('Card Pass Daily', 'card_pass_daily', 'DAILY', 1000, '{"unlimited_standard":true,"premium_discount":10}'),
  ('Card Pass Monthly', 'card_pass_monthly', 'MONTHLY', 20000, '{"unlimited_standard":true,"premium_discount":25,"bonus_multiplier":1.2}')
ON CONFLICT (plan_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS sent_cards (
  id BIGSERIAL PRIMARY KEY,
  sender_id BIGINT NOT NULL REFERENCES users(id),
  receiver_id BIGINT REFERENCES users(id),
  card_id BIGINT NOT NULL REFERENCES catalogue_cards(id),
  message TEXT,
  anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  scheduled_for TIMESTAMP,
  sent_at TIMESTAMP,
  delivered_at TIMESTAMP,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  points_awarded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Passport
CREATE TABLE IF NOT EXISTS passports (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id),
  city VARCHAR(120),
  country VARCHAR(80),
  country_code VARCHAR(2),
  lat DECIMAL(10,7),
  lng DECIMAL(10,7),
  status VARCHAR(20) NOT NULL DEFAULT 'INACTIVE',
  starts_at TIMESTAMP,
  expires_at TIMESTAMP,
  activated_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS passport_payments (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id),
  passport_id BIGINT REFERENCES passports(id),
  amount_frw BIGINT NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'RWF',
  amount_currency DECIMAL(12,2),
  rate_used DECIMAL(18,8),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  duration_days INTEGER NOT NULL DEFAULT 7,
  payment_intent_id BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Advertisements
CREATE TABLE IF NOT EXISTS ad_placements (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  description TEXT,
  price_frw BIGINT NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO ad_placements (code, name, price_frw, sort_order) VALUES
  ('TOPBAR', 'Topbar announcement', 5000, 1),
  ('STORIES', 'Stories (sponsored)', 10000, 2),
  ('LANDING', 'Landing page', 15000, 3),
  ('DISCOVER', 'Discover feed/People cards', 8000, 4)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS advertisements (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id),
  advertiser_name VARCHAR(140),
  title VARCHAR(160) NOT NULL,
  description TEXT,
  image_url TEXT,
  image_key VARCHAR(255),
  video_url TEXT,
  cta_label VARCHAR(40),
  destination_url TEXT,
  placements TEXT[], -- array of placement codes
  start_date DATE,
  end_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  moderation_note TEXT,
  reviewed_by BIGINT,
  reviewed_at TIMESTAMP,
  price_frw BIGINT DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'RWF',
  amount_currency DECIMAL(12,2),
  rate_used DECIMAL(18,8),
  payment_intent_id BIGINT,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  targeting_age_min INTEGER,
  targeting_age_max INTEGER,
  targeting_interests TEXT[],
  targeting_cities TEXT[],
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ad_impressions (
  id BIGSERIAL PRIMARY KEY,
  ad_id BIGINT NOT NULL REFERENCES advertisements(id) ON DELETE CASCADE,
  user_id BIGINT,
  placement VARCHAR(40),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ad_clicks (
  id BIGSERIAL PRIMARY KEY,
  ad_id BIGINT NOT NULL REFERENCES advertisements(id) ON DELETE CASCADE,
  user_id BIGINT,
  placement VARCHAR(40),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Announcements
CREATE TABLE IF NOT EXISTS announcements (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(200),
  message TEXT NOT NULL,
  link_url TEXT,
  placement VARCHAR(20) NOT NULL DEFAULT 'TOPBAR',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at TIMESTAMP DEFAULT NOW(),
  ends_at TIMESTAMP,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Reports/Safety
CREATE TABLE IF NOT EXISTS report_categories (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  description TEXT,
  severity VARCHAR(20) DEFAULT 'MEDIUM',
  consequences TEXT,
  legal_references TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO report_categories (code, name, description, severity, consequences, legal_references, sort_order) VALUES
  ('HARASSMENT', 'Harassment/abuse', 'Bullying, harassment, abuse', 'HIGH', 'Warning → Content removal → Temporary suspension → Permanent ban', 'To be verified by a lawyer', 1),
  ('SCAM', 'Scam/fraud/money requests', 'Fraudulent activity, money requests', 'CRITICAL', 'Account freeze → Permanent ban → Cooperation with law enforcement where required', 'To be verified by a lawyer', 2),
  ('FAKE_PROFILE', 'Fake profile/impersonation', 'Impersonation, fake accounts', 'HIGH', 'Warning → Content removal → Suspension → Permanent ban', 'To be verified by a lawyer', 3),
  ('PRIVACY_VIOLATION', 'Stolen photos/privacy violation', 'Non-consensual sharing of private content', 'CRITICAL', 'Immediate suspension → Permanent ban → Cooperation with law enforcement where required', 'To be verified by a lawyer', 4),
  ('INAPPROPRIATE', 'Inappropriate/sexual content', 'Explicit or inappropriate content', 'HIGH', 'Content removal → Suspension → Permanent ban', 'To be verified by a lawyer', 5),
  ('HATE_SPEECH', 'Hate speech/discrimination', 'Hateful or discriminatory content', 'HIGH', 'Warning → Content removal → Suspension → Permanent ban', 'To be verified by a lawyer', 6),
  ('THREATS', 'Threats/violence', 'Threats of harm or violence', 'CRITICAL', 'Immediate suspension → Permanent ban → Cooperation with law enforcement where required', 'To be verified by a lawyer', 7),
  ('CHILD_SAFETY', 'Child safety', 'Any exploitation or endangerment of minors', 'CRITICAL', 'Immediate permanent ban → Account/wallet freeze → Report to authorities', 'To be verified by a lawyer', 8),
  ('SPAM', 'Spam/unwanted ads', 'Spam, unwanted advertisements', 'MEDIUM', 'Warning → Content removal → Temporary suspension', 'To be verified by a lawyer', 9),
  ('OTHER', 'Other', 'Other violations', 'MEDIUM', 'Case-by-case review', 'To be verified by a lawyer', 10)
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS policy_documents (
  id BIGSERIAL PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  content TEXT NOT NULL,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO policy_documents (slug, title, content) VALUES
  ('crime-and-punishment', 'What is not allowed and what happens', '# Crime and Punishment Policy\n\nThis policy outlines consequences for violations. Legal references marked "to be verified by a lawyer".\n\n## Safety Tips\n- Never send money to strangers\n- Meet in public places\n- Use block and report features\n- Protect your personal information')
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS reports (
  id BIGSERIAL PRIMARY KEY,
  reporter_id BIGINT NOT NULL REFERENCES users(id),
  reported_user_id BIGINT REFERENCES users(id),
  category_id BIGINT REFERENCES report_categories(id),
  category_code VARCHAR(40),
  content_type VARCHAR(40), -- USER|STORY|MESSAGE|COMMUNITY|AD
  content_id BIGINT,
  reason TEXT,
  description TEXT,
  evidence_urls TEXT[],
  anonymous_to_reported BOOLEAN NOT NULL DEFAULT FALSE,
  reference_number VARCHAR(40) NOT NULL UNIQUE,
  status VARCHAR(30) NOT NULL DEFAULT 'RECEIVED',
  severity VARCHAR(20) DEFAULT 'MEDIUM',
  assigned_to BIGINT,
  internal_notes TEXT,
  resolved_at TIMESTAMP,
  resolved_by BIGINT,
  resolution_action VARCHAR(40),
  resolution_note TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS report_actions (
  id BIGSERIAL PRIMARY KEY,
  report_id BIGINT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  actor_id BIGINT NOT NULL REFERENCES users(id),
  action VARCHAR(40) NOT NULL,
  note TEXT,
  target_user_id BIGINT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON reports(reporter_id);
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='reports' AND column_name='reported_user_id'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_reports_reported ON reports(reported_user_id);
  END IF;
END $$;

-- Add columns to users if missing
ALTER TABLE users ADD COLUMN IF NOT EXISTS fantasy_adult_opt_in BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS current_tier_code VARCHAR(40) DEFAULT 'ROOKIE';

-- Seat holds table if not exists
CREATE TABLE IF NOT EXISTS seat_holds (
  id BIGSERIAL PRIMARY KEY,
  experience_id BIGINT NOT NULL,
  slot_id BIGINT,
  user_id BIGINT,
  session_id VARCHAR(80),
  quantity INTEGER NOT NULL DEFAULT 1,
  held_at TIMESTAMP NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'HELD'
);

CREATE INDEX IF NOT EXISTS idx_seat_holds_exp ON seat_holds(expires_at);

