CREATE TABLE public.user_carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_user_id text NOT NULL UNIQUE,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.user_carts TO service_role;

ALTER TABLE public.user_carts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "No direct client access to carts"
  ON public.user_carts FOR SELECT USING (false);