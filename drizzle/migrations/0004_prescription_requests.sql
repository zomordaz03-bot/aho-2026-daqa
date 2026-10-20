CREATE TABLE public.prescription_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  external_user_id text NOT NULL,
  store_id text NOT NULL,
  store_name text,
  image_path text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'new',
  email_sent boolean NOT NULL DEFAULT false
);
GRANT ALL ON public.prescription_requests TO service_role;
ALTER TABLE public.prescription_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "No direct client access to prescriptions" ON public.prescription_requests FOR SELECT USING (false);
CREATE INDEX prescription_requests_user_idx ON public.prescription_requests (external_user_id, created_at DESC);