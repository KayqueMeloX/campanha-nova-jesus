CREATE TABLE public.mundpay_pending_tracking (
  email text PRIMARY KEY,
  order_id text NOT NULL,
  tracking jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.mundpay_pending_tracking TO service_role;
ALTER TABLE public.mundpay_pending_tracking ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.mundpay_pending_tracking IS 'Ad tracking from a non-paid Mundpay order, reused when the same buyer pays from another browser. Server only: no public policies.';
