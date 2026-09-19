CREATE TABLE public.payment_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference text NOT NULL UNIQUE,
  external_user_id text NOT NULL,
  purpose text NOT NULL DEFAULT 'wallet_topup',
  amount_piasters integer NOT NULL,
  currency text NOT NULL DEFAULT 'EGP',
  status text NOT NULL DEFAULT 'pending',
  provider text NOT NULL DEFAULT 'easykash',
  provider_reference text,
  payment_method text,
  redirect_url text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX payment_intents_user_idx ON public.payment_intents (external_user_id, created_at DESC);
CREATE INDEX payment_intents_provider_ref_idx ON public.payment_intents (provider_reference);

GRANT ALL ON public.payment_intents TO service_role;

ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "No direct client access to payment intents"
  ON public.payment_intents FOR SELECT USING (false);