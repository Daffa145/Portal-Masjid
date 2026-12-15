-- ============================================================================
-- Migration 0005: Bucket Storage untuk Galeri Masjid
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('gallery', 'gallery', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "gallery_bucket_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'gallery');

CREATE POLICY "gallery_bucket_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'gallery'
    AND public.has_permission(auth.uid(), 'gallery.manage')
  );

CREATE POLICY "gallery_bucket_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'gallery'
    AND public.has_permission(auth.uid(), 'gallery.manage')
  );

CREATE POLICY "gallery_bucket_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'gallery'
    AND public.has_permission(auth.uid(), 'gallery.manage')
  );
