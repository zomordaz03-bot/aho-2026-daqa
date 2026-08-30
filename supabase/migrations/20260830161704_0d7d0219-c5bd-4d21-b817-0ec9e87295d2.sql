CREATE TABLE public.plus_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_user_id text NOT NULL UNIQUE,
  plan text NOT NULL DEFAULT 'single',
  cycle text NOT NULL DEFAULT 'monthly',
  status text NOT NULL DEFAULT 'none',
  auto_renew boolean NOT NULL DEFAULT true,
  price_piasters integer NOT NULL DEFAULT 0,
  renewal_price_piasters integer NOT NULL DEFAULT 0,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  cancelled_at timestamptz,
  provider_reference text,
  last_event text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.plus_subscriptions TO service_role;

ALTER TABLE public.plus_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "No direct client access to plus subscriptions"
ON public.plus_subscriptions FOR SELECT
USING (false);