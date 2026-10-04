CREATE TABLE public.crash_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  fingerprint text NOT NULL,
  platform text NOT NULL,
  app_version text,
  build_number text,
  os_version text,
  device_model text,
  message text NOT NULL,
  stack text,
  screen text,
  is_fatal boolean NOT NULL DEFAULT false,
  ai_status text NOT NULL DEFAULT 'pending',
  ai_diagnosis text
);
CREATE INDEX crash_reports_fp_idx ON public.crash_reports(fingerprint, created_at DESC);
GRANT ALL ON public.crash_reports TO service_role;
ALTER TABLE public.crash_reports ENABLE ROW LEVEL SECURITY;