CREATE TABLE IF NOT EXISTS public.mundpay_pending_tracking (
  email text PRIMARY KEY,
  order_id text NOT NULL,
  tracking jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Grant, row security and comment are safe to run again. A missing service_role role is ignored.
DO $$
BEGIN
  IF to_regclass('public.mundpay_pending_tracking') IS NULL THEN
    RETURN;
  END IF;
  BEGIN
    GRANT ALL ON TABLE public.mundpay_pending_tracking TO service_role;
  EXCEPTION
    WHEN undefined_object THEN
      NULL;
  END;
  ALTER TABLE public.mundpay_pending_tracking ENABLE ROW LEVEL SECURITY;
  COMMENT ON TABLE public.mundpay_pending_tracking IS 'Ad tracking from a non-paid Mundpay order, reused when the same buyer pays from another browser. Server only: no public policies.';
END $$;
