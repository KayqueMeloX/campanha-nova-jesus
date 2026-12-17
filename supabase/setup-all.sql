-- Idempotent setup for this project's own Supabase database.
-- Safe to run more than once on an empty database or one that already has these objects.
-- Does not copy rows. Service role bypasses RLS; the snapshot defines no policies.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  name text,
  message text NOT NULL,
  page text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','answered')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.support_messages TO service_role;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS support_messages_created_at_idx ON public.support_messages (created_at DESC);

CREATE TABLE IF NOT EXISTS public.mundpay_recovery_states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL UNIQUE CHECK (length(order_id) BETWEEN 1 AND 100),
  paid boolean NOT NULL DEFAULT false,
  sent_at timestamptz,
  claim_id uuid,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
GRANT ALL ON public.mundpay_recovery_states TO service_role;
ALTER TABLE public.mundpay_recovery_states ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.claim_mundpay_recovery(p_order_id text, p_claim_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE claimed text;
BEGIN
  INSERT INTO public.mundpay_recovery_states(order_id, claim_id, claimed_at)
  VALUES(p_order_id, p_claim_id, now())
  ON CONFLICT(order_id) DO UPDATE SET claim_id = EXCLUDED.claim_id, claimed_at = now(), updated_at = now()
  WHERE NOT mundpay_recovery_states.paid AND mundpay_recovery_states.sent_at IS NULL
  AND (mundpay_recovery_states.claimed_at IS NULL OR mundpay_recovery_states.claimed_at < now() - interval '20 minutes')
  RETURNING order_id INTO claimed;
  RETURN claimed IS NOT NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_mundpay_recovery(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_mundpay_recovery(text, uuid) TO service_role;

CREATE TABLE IF NOT EXISTS public.delivery_orders (
  order_id text PRIMARY KEY CHECK (char_length(order_id) BETWEEN 1 AND 100),
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.delivery_orders TO service_role;
ALTER TABLE public.delivery_orders ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: only server code using the service role reads or writes paid orders.

CREATE TABLE IF NOT EXISTS public.meta_checkout_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lookup_key text NOT NULL,
  fbp text,
  fbc text,
  client_ip text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meta_checkout_signals_lookup_idx ON public.meta_checkout_signals (lookup_key, created_at DESC);
GRANT ALL ON public.meta_checkout_signals TO service_role;
ALTER TABLE public.meta_checkout_signals ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.meta_checkout_signals IS 'Browser signals saved at checkout start so the payment webhook can match the sale in Meta. Server only: no public policies.';

CREATE TABLE IF NOT EXISTS public.mundpay_pending_tracking (
  email text PRIMARY KEY,
  order_id text NOT NULL,
  tracking jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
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

-- Private bucket used by signed downloads when DELIVERY_GATING is on.
-- PDF objects are not inserted here; upload the files in public/media/ebooks/ separately.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('ebooks', 'ebooks', false)
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;
