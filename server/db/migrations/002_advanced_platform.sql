-- Migration 002: Advanced 4-Role Auth, Profile Management, 9-Room Virtual Tour,
-- 3-Tier Membership/Loyalty Ledger, Invoices, and Google Ecosystem OAuth Storage
-- Compatible with PostgreSQL 15+ (Asia/Jakarta | IDR)

-- 1. Expand users for 4 roles, manual registration approval workflow, and rich profile fields
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('customer', 'staff', 'admin', 'owner'));

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'pending_approval', 'suspended')),
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS notification_prefs JSONB NOT NULL DEFAULT '{"booking":true,"promo":false,"security":true}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 2. Session tracking (Remember Me + Logout Other Devices) & Login Activity Audit
CREATE TABLE IF NOT EXISTS user_sessions (
  jti TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_label TEXT NOT NULL,
  remember_me BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS login_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  device_label TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('success', 'failed', 'blocked_role', 'pending_approval')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ
);

-- 3. Staff profile link & operational availability
ALTER TABLE staff
  ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS specialty TEXT,
  ADD COLUMN IF NOT EXISTS availability_status TEXT NOT NULL DEFAULT 'available'
    CHECK (availability_status IN ('available', 'busy', 'off')),
  ADD COLUMN IF NOT EXISTS publishable_experience TEXT;

-- 4. 9-Stop Sequential 360 Virtual Tour Rooms metadata
ALTER TABLE rooms
  ADD COLUMN IF NOT EXISTS sequence_order INT NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Treatment',
  ADD COLUMN IF NOT EXISTS panorama_url TEXT,
  ADD COLUMN IF NOT EXISTS asset_origin TEXT NOT NULL DEFAULT 'development_placeholder'
    CHECK (asset_origin IN ('development_placeholder', 'verified_actual'));

-- 5. Official Invoices (1:1 per booking, unique invoice_no)
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no TEXT NOT NULL UNIQUE,
  booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id),
  subtotal_idr BIGINT NOT NULL CHECK (subtotal_idr >= 0),
  discount_idr BIGINT NOT NULL DEFAULT 0,
  points_used INT NOT NULL DEFAULT 0,
  points_value_idr BIGINT NOT NULL DEFAULT 0,
  total_idr BIGINT NOT NULL CHECK (total_idr >= 0),
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  email_sent_at TIMESTAMPTZ,
  drive_file_id TEXT
);

-- 6. Configurable 3-Tier Membership (Bronze, Silver, Gold) & Idempotent Loyalty Point Ledger
CREATE TABLE IF NOT EXISTS membership_config (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  point_base_amount_idr BIGINT NOT NULL DEFAULT 10000 CHECK (point_base_amount_idr > 0),
  points_per_base INT NOT NULL DEFAULT 1 CHECK (points_per_base > 0),
  evaluation_period TEXT NOT NULL DEFAULT 'annual_12m'
    CHECK (evaluation_period IN ('permanent', 'semi_annual_6m', 'annual_12m')),
  reverse_points_on_refund BOOLEAN NOT NULL DEFAULT TRUE,
  tiers_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_memberships (
  customer_id UUID PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
  member_code TEXT NOT NULL UNIQUE,
  tier TEXT NOT NULL DEFAULT 'Bronze' CHECK (tier IN ('Bronze', 'Silver', 'Gold')),
  total_spend_idr BIGINT NOT NULL DEFAULT 0 CHECK (total_spend_idr >= 0),
  point_balance INT NOT NULL DEFAULT 0 CHECK (point_balance >= 0),
  total_points_earned INT NOT NULL DEFAULT 0 CHECK (total_points_earned >= 0),
  total_points_redeemed INT NOT NULL DEFAULT 0 CHECK (total_points_redeemed >= 0),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive'))
);

CREATE TABLE IF NOT EXISTS loyalty_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_prefix TEXT NOT NULL,
  title TEXT NOT NULL,
  reward_type TEXT NOT NULL CHECK (reward_type IN ('discount_nominal', 'discount_percent', 'bonus_service')),
  value_amount INT NOT NULL CHECK (value_amount >= 0),
  points_required INT NOT NULL CHECK (points_required > 0),
  validity_days INT NOT NULL DEFAULT 30,
  max_redemptions_per_member INT NOT NULL DEFAULT 5,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS loyalty_point_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL UNIQUE,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('earned', 'redeemed', 'reversed', 'promo_bonus', 'expired')),
  points_delta INT NOT NULL,
  reference_code TEXT NOT NULL,
  description TEXT NOT NULL,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS redeemed_vouchers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_code TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  reward_id UUID NOT NULL REFERENCES loyalty_rewards(id),
  points_spent INT NOT NULL CHECK (points_spent > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'used', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_booking_id UUID REFERENCES bookings(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Google Ecosystem OAuth 2.0 (Encrypted Tokens) & Idempotent Calendar Sync
CREATE TABLE IF NOT EXISTS google_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_scope TEXT NOT NULL UNIQUE, -- 'salon_workspace' or user_id
  google_email TEXT,
  scopes TEXT[] NOT NULL DEFAULT '{}',
  encrypted_access_token TEXT NOT NULL,
  encrypted_refresh_token TEXT,
  token_iv TEXT NOT NULL,
  token_auth_tag TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  drive_folders_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'connected' CHECK (status IN ('connected', 'expired', 'disconnected', 'error')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS google_calendar_events (
  booking_id UUID PRIMARY KEY REFERENCES bookings(id) ON DELETE CASCADE,
  booking_code TEXT NOT NULL UNIQUE,
  google_calendar_id TEXT NOT NULL,
  google_event_id TEXT NOT NULL UNIQUE,
  last_synced_status TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
