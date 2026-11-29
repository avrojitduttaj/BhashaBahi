-- Operational Shop Database Schema (bhashabahi_shop_*)
-- Isolated per shop. Each shop has its own PostgreSQL database and dedicated role.

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  aliases TEXT[] NOT NULL DEFAULT '{}',
  unit TEXT NOT NULL,
  selling_price_paise INTEGER CHECK (selling_price_paise IS NULL OR selling_price_paise >= 0),
  stock_quantity INTEGER NOT NULL CHECK (stock_quantity >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  customer_id TEXT REFERENCES customers(id),
  customer_name_snapshot TEXT,
  bill_total_paise INTEGER NOT NULL CHECK (bill_total_paise >= 0),
  cash_received_paise INTEGER NOT NULL CHECK (cash_received_paise >= 0),
  credit_created_paise INTEGER NOT NULL CHECK (credit_created_paise >= 0),
  status TEXT NOT NULL CHECK (status IN ('confirmed', 'voided')),
  transcript TEXT,
  created_by_user_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_payment_split CHECK (bill_total_paise = cash_received_paise + credit_created_paise)
);

CREATE TABLE IF NOT EXISTS sale_items (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id),
  product_name_snapshot TEXT NOT NULL,
  unit_snapshot TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_paise INTEGER CHECK (unit_price_paise IS NULL OR unit_price_paise >= 0),
  line_total_paise INTEGER NOT NULL CHECK (line_total_paise >= 0)
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  sale_id TEXT REFERENCES sales(id),
  customer_id TEXT REFERENCES customers(id),
  payment_type TEXT NOT NULL CHECK (payment_type IN ('sale_cash', 'credit_repayment')),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  created_by_user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ledger sign convention:
--   credit_sale: positive amount_paise (increases amount owed by customer)
--   repayment:   negative amount_paise (reduces amount owed by customer)
--   Customer outstanding balance = COALESCE(SUM(amount_paise), 0)
CREATE TABLE IF NOT EXISTS credit_ledger_entries (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id),
  sale_id TEXT REFERENCES sales(id),
  entry_type TEXT NOT NULL CHECK (entry_type IN ('credit_sale', 'repayment')),
  amount_paise INTEGER NOT NULL,
  note TEXT,
  created_by_user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  movement_type TEXT NOT NULL CHECK (movement_type IN ('sale_out', 'stock_in', 'adjustment')),
  quantity_delta INTEGER NOT NULL,
  source_transaction_id TEXT NOT NULL,
  created_by_user_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS idempotency_records (
  idempotency_key TEXT PRIMARY KEY,
  operation TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  response_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shop_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT,
  outcome TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_norm_name ON products(normalized_name);
CREATE INDEX IF NOT EXISTS idx_customers_norm_name ON customers(normalized_name);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_customer ON credit_ledger_entries(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id, created_at DESC);
