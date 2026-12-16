CREATE TABLE public.delivery_orders (
  order_id TEXT PRIMARY KEY CHECK (char_length(order_id) BETWEEN 1 AND 100),
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT ALL ON public.delivery_orders TO service_role;
ALTER TABLE public.delivery_orders ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: only server code using the service role reads or writes paid orders.