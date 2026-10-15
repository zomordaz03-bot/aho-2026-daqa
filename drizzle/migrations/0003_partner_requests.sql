CREATE TABLE public.partner_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  phone text NOT NULL,
  whatsapp text NOT NULL,
  business_type text NOT NULL,
  business_name text,
  city text,
  notes text,
  email_sent boolean NOT NULL DEFAULT false
);
GRANT ALL ON public.partner_requests TO service_role;
ALTER TABLE public.partner_requests ENABLE ROW LEVEL SECURITY;
CREATE INDEX partner_requests_phone_idx ON public.partner_requests (phone, created_at DESC);