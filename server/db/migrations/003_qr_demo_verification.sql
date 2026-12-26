-- Aurelia House of Beauty — Migration 003
-- Adds signed Booking QR Check-in verification, immutable check-in audit trail,
-- separated Demo Mode session isolation, and backend-validated Payment Verification stamps.

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS qr_token VARCHAR(128) UNIQUE,
  ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS checked_in_by VARCHAR(120),
  ADD COLUMN IF NOT EXISTS checked_in_by_role VARCHAR(32),
  ADD COLUMN IF NOT EXISTS payment_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS payment_verification_status VARCHAR(32) NOT NULL DEFAULT 'pending_payment'
    CHECK (payment_verification_status IN ('verified', 'pending_payment', 'processing', 'unverified', 'failed', 'cancelled')),
  ADD COLUMN IF NOT EXISTS payment_reference_no VARCHAR(120),
  ADD COLUMN IF NOT EXISTS payment_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS payment_verified_by VARCHAR(120),
  ADD COLUMN IF NOT EXISTS payment_verified_via VARCHAR(48);

CREATE TABLE IF NOT EXISTS booking_checkin_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code VARCHAR(32) NOT NULL,
  qr_token_hash VARCHAR(128) NOT NULL,
  action VARCHAR(24) NOT NULL CHECK (action IN ('verified_checkin', 'reverted_checkin', 'rejected_attempt')),
  actor_user_id VARCHAR(64) NOT NULL,
  actor_name VARCHAR(120) NOT NULL,
  actor_role VARCHAR(24) NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_booking_checkin_logs_code ON booking_checkin_logs (booking_code, created_at DESC);

CREATE TABLE IF NOT EXISTS payment_verification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no VARCHAR(64) NOT NULL,
  booking_code VARCHAR(32) NOT NULL,
  verification_status VARCHAR(32) NOT NULL,
  verification_source VARCHAR(48) NOT NULL CHECK (verification_source IN ('payment_gateway_webhook', 'admin_cash_verification', 'manual_reversal')),
  reference_no VARCHAR(120),
  verified_amount_idr BIGINT NOT NULL DEFAULT 0,
  verified_by VARCHAR(120) NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS demo_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  demo_role VARCHAR(24) NOT NULL CHECK (demo_role IN ('customer', 'staff', 'admin', 'owner')),
  demo_email VARCHAR(160) NOT NULL,
  jti_hash VARCHAR(128) NOT NULL UNIQUE,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS owner_pdf_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type VARCHAR(64) NOT NULL,
  period_label VARCHAR(80) NOT NULL,
  approved_by_user_id VARCHAR(64) NOT NULL,
  approved_by_name VARCHAR(120) NOT NULL,
  signature_digest VARCHAR(128) NOT NULL,
  approved_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
