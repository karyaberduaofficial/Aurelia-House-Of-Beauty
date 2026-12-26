-- BeautyFlow PostgreSQL Baseline Schema (Single-Location Salon & Wellness PWA)
-- Timezone: Asia/Jakarta | Currency: IDR

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. Identity & Granular RBAC
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'admin', 'owner')),
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Customers & Separated Consents
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES users(id),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  marketing_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Staff & Verifiable Certifications
CREATE TABLE staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID NOT NULL REFERENCES staff(id),
  title TEXT NOT NULL,
  issuer TEXT NOT NULL,
  is_internal_training BOOLEAN NOT NULL DEFAULT TRUE,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('unverified', 'verified', 'expired')),
  expiry_date DATE,
  public_visible BOOLEAN NOT NULL DEFAULT TRUE
);

-- 4. Service Catalog & Rooms
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  duration_minutes INT NOT NULL CHECK (duration_minutes > 0),
  buffer_minutes INT NOT NULL DEFAULT 15,
  price_idr BIGINT NOT NULL CHECK (price_idr >= 0),
  is_starting_price BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  capacity INT NOT NULL DEFAULT 1 CHECK (capacity > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 5. Unified Online & Walk-in Bookings (Anti Double-Booking)
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  customer_id UUID NOT NULL REFERENCES customers(id),
  assigned_staff_id UUID REFERENCES staff(id),
  room_id UUID NOT NULL REFERENCES rooms(id),
  source TEXT NOT NULL CHECK (source IN ('Online', 'Walk-in')),
  slot_range TSTZRANGE NOT NULL,
  status TEXT NOT NULL CHECK (status IN (
    'Draft','Pending Payment','Pending Confirmation','Confirmed',
    'Checked-in','In Service','Completed','Cancelled','Rescheduled',
    'No-show','Refund Pending','Refunded'
  )),
  total_idr BIGINT NOT NULL CHECK (total_idr >= 0),
  bom_deducted BOOLEAN NOT NULL DEFAULT FALSE,
  points_credited BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  EXCLUDE USING gist (
    assigned_staff_id WITH =,
    slot_range WITH &&
  ) WHERE (assigned_staff_id IS NOT NULL AND status IN ('Confirmed', 'Checked-in', 'In Service'))
);

-- 6. Before-After Media with Strictly Separated Consents
CREATE TABLE media_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  internal_documentation_consent BOOLEAN NOT NULL DEFAULT FALSE,
  marketing_publication_consent BOOLEAN NOT NULL DEFAULT FALSE,
  policy_version TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Idempotent Transactions & Payment Webhooks
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_no TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  booking_id UUID REFERENCES bookings(id),
  net_amount_idr BIGINT NOT NULL CHECK (net_amount_idr >= 0),
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Paid', 'Refund Pending', 'Refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payment_webhooks (
  event_id TEXT PRIMARY KEY,
  signature_verified BOOLEAN NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Inventory & Non-Negative Stock Ledger
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  stock_qty INT NOT NULL CHECK (stock_qty >= 0),
  min_stock INT NOT NULL DEFAULT 0,
  expiry_date DATE
);

-- 9. Immutable Audit Logs (No UPDATE / DELETE allowed)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  outcome TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION prevent_audit_mutation() RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is immutable and cannot be updated or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_logs_immutable
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();
