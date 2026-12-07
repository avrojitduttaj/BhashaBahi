-- Control-Plane Database Schema (bhashabahi_control)
-- Stores ONLY platform identities, shop registry, memberships, DB assignments, sessions, and audit logs.
-- Never stores shop-level sales, inventory, customer balances, or transaction history.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;

CREATE TABLE IF NOT EXISTS shops (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('provisioning', 'active', 'suspended', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shop_memberships (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'staff')),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, shop_id)
);

CREATE TABLE IF NOT EXISTS shop_db_assignments (
  shop_id TEXT PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE,
  db_name TEXT NOT NULL UNIQUE,
  secret_ref TEXT NOT NULL,
  migration_version INTEGER NOT NULL DEFAULT 1,
  provisioning_status TEXT NOT NULL CHECK (provisioning_status IN ('pending', 'active', 'failed')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  request_id TEXT NOT NULL,
  user_id TEXT,
  shop_id TEXT,
  action TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('allowed', 'denied', 'error')),
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_memberships_user_shop ON shop_memberships(user_id, shop_id);
CREATE INDEX IF NOT EXISTS idx_audit_shop_created ON platform_audit_logs(shop_id, created_at DESC);

-- SaaS Subscriptions (Control-Plane Only)
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL UNIQUE REFERENCES shops(id) ON DELETE CASCADE,
  plan_key TEXT NOT NULL CHECK (plan_key IN ('starter', 'plus')),
  pending_plan_key TEXT CHECK (pending_plan_key IN ('starter', 'plus')),
  status TEXT NOT NULL CHECK (status IN ('trialing', 'authenticated', 'active', 'past_due', 'cancelled', 'expired')),
  ended_from_trial BOOLEAN NOT NULL DEFAULT FALSE,
  trial_starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  trial_ends_at TIMESTAMPTZ NOT NULL,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  cancelled_at TIMESTAMPTZ,
  last_provider_event_at TIMESTAMPTZ,
  provider TEXT NOT NULL DEFAULT 'none' CHECK (provider IN ('none', 'razorpay', 'dev_mock')),
  provider_customer_id TEXT,
  provider_subscription_id TEXT UNIQUE,
  provider_plan_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Webhook Idempotency & Audit Log
CREATE TABLE IF NOT EXISTS billing_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  subscription_id TEXT REFERENCES subscriptions(id) ON DELETE SET NULL,
  payload_hash TEXT NOT NULL,
  processing_status TEXT NOT NULL CHECK (processing_status IN ('processed', 'ignored', 'failed')),
  error_detail TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Server-Recorded Billing Invoices (all amounts in integer paise)
CREATE TABLE IF NOT EXISTS billing_invoices (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  subscription_id TEXT NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  provider_payment_id TEXT UNIQUE,
  provider_invoice_id TEXT,
  amount_paise INTEGER NOT NULL CHECK (amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL CHECK (status IN ('paid', 'failed', 'refunded', 'pending')),
  invoice_url TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Support / Contact Form Submissions
CREATE TABLE IF NOT EXISTS contact_inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  shop_name TEXT,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Idempotent Trial & Billing Notification Log
CREATE TABLE IF NOT EXISTS notification_logs (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  notification_key TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL DEFAULT 'email',
  status TEXT NOT NULL CHECK (status IN ('queued', 'sent', 'skipped')),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_status_trial ON subscriptions(status, trial_ends_at);
CREATE INDEX IF NOT EXISTS idx_invoices_shop_created ON billing_invoices(shop_id, created_at DESC);

ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS pending_plan_key TEXT CHECK (pending_plan_key IN ('starter', 'plus'));
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS ended_from_trial BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS last_provider_event_at TIMESTAMPTZ;

-- Idempotent backfill for any existing active non-demo shops missing a subscription row
INSERT INTO subscriptions (id, shop_id, plan_key, status, trial_starts_at, trial_ends_at, provider)
SELECT 'sub_' || s.id, s.id, 'starter', 'trialing', NOW(), NOW() + INTERVAL '30 days', 'none'
FROM shops s
LEFT JOIN subscriptions sub ON sub.shop_id = s.id
WHERE sub.id IS NULL AND s.status = 'active'
ON CONFLICT (shop_id) DO NOTHING;
