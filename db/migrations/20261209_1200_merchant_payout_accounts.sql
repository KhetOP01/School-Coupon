ALTER TABLE merchants
  ADD COLUMN IF NOT EXISTS payout_bank_name VARCHAR(100),
  ADD COLUMN IF NOT EXISTS payout_account_number VARCHAR(50),
  ADD COLUMN IF NOT EXISTS payout_account_name VARCHAR(150);

ALTER TABLE merchant_wallet_transactions
  ADD COLUMN IF NOT EXISTS payout_method VARCHAR(20);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_merchant_wallet_payout_method'
  ) THEN
    ALTER TABLE merchant_wallet_transactions
      ADD CONSTRAINT chk_merchant_wallet_payout_method
      CHECK (payout_method IS NULL OR payout_method IN ('CASH', 'BANK_TRANSFER'));
  END IF;
END
$$;
