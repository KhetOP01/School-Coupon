ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS monthly_rent_amount NUMERIC(10, 2)
    CHECK (monthly_rent_amount IS NULL OR monthly_rent_amount >= 0);

CREATE TABLE IF NOT EXISTS school_wallet_settings (
  id INT PRIMARY KEY CHECK (id = 1),
  default_monthly_rent NUMERIC(10, 2) NOT NULL DEFAULT 1500.00 CHECK (default_monthly_rent >= 0),
  withdraw_start_day INT NOT NULL DEFAULT 1 CHECK (withdraw_start_day BETWEEN 1 AND 31),
  withdraw_end_day INT NOT NULL DEFAULT 10 CHECK (withdraw_end_day BETWEEN 1 AND 31),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO school_wallet_settings (id, default_monthly_rent, withdraw_start_day, withdraw_end_day)
VALUES (1, 1500.00, 1, 10)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS merchant_wallet_transactions (
  id SERIAL PRIMARY KEY,
  merchant_id INT NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  entry_type VARCHAR(20) NOT NULL CHECK (entry_type IN ('WITHDRAW', 'DEDUCT_RENT')),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  billing_month VARCHAR(7),
  note VARCHAR(255),
  created_by_staff_id INT,
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_merchant_wallet_rent_month
  ON merchant_wallet_transactions(merchant_id, billing_month)
  WHERE entry_type = 'DEDUCT_RENT';

CREATE INDEX IF NOT EXISTS idx_merchant_wallet_tx_merchant_created
  ON merchant_wallet_transactions(merchant_id, created_at DESC);
