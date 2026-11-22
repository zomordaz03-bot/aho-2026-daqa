DROP POLICY IF EXISTS "Public reads app content images" ON storage.objects;
CREATE POLICY "Admins read app content images"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'app-content'
  AND public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
);