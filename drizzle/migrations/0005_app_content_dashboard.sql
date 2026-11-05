DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE TABLE public.app_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section text NOT NULL CHECK (section IN ('discover','launch_ad','featured_store','flash_deal')),
  title text NOT NULL DEFAULT '',
  image_url text,
  store_id text,
  store_name text,
  price_piasters integer,
  old_price_piasters integer,
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_content TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_content TO authenticated;
GRANT ALL ON public.app_content TO service_role;
ALTER TABLE public.app_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads active content" ON public.app_content FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "Admins read all content" ON public.app_content FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins insert content" ON public.app_content FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update content" ON public.app_content FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete content" ON public.app_content FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Public reads app content images" ON storage.objects FOR SELECT USING (bucket_id = 'app-content');
CREATE POLICY "Admins upload app content images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'app-content' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete app content images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'app-content' AND public.has_role(auth.uid(), 'admin'));