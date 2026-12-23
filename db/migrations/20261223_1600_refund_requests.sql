CREATE TABLE IF NOT EXISTS public.refund_requests (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  parent_id INTEGER REFERENCES public.parents(id) ON DELETE SET NULL,
  request_type VARCHAR(20) NOT NULL CHECK (request_type IN ('WITHDRAW', 'DEPARTURE')),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
  reason TEXT,
  payout_method VARCHAR(20) NOT NULL DEFAULT 'CASH' CHECK (payout_method IN ('CASH', 'BANK_TRANSFER')),
  bank_info VARCHAR(150),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  admin_note TEXT,
  processed_by VARCHAR(100),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_refund_requests_status_created
  ON public.refund_requests (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_refund_requests_student_id
  ON public.refund_requests (student_id, created_at DESC);
