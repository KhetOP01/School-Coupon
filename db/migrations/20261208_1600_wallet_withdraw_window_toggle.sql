ALTER TABLE school_wallet_settings
  ADD COLUMN IF NOT EXISTS enforce_withdraw_window BOOLEAN NOT NULL DEFAULT false;

UPDATE school_wallet_settings
SET enforce_withdraw_window = false
WHERE id = 1;
