CREATE TABLE public.mundpay_recovery_states (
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
CREATE FUNCTION public.claim_mundpay_recovery(p_order_id text, p_claim_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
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