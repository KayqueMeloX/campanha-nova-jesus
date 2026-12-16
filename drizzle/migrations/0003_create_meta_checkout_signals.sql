CREATE TABLE public.meta_checkout_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lookup_key text NOT NULL,
  fbp text,
  fbc text,
  client_ip text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX meta_checkout_signals_lookup_idx ON public.meta_checkout_signals (lookup_key, created_at DESC);
GRANT ALL ON public.meta_checkout_signals TO service_role;
ALTER TABLE public.meta_checkout_signals ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.meta_checkout_signals IS 'Browser signals saved at checkout start so the payment webhook can match the sale in Meta. Server only: no public policies.';