-- ============================================================================
-- Migration 0007: Gambar Cover Berita & Artikel (posts.cover_url + bucket posts)
-- ============================================================================

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS cover_url TEXT DEFAULT NULL;

INSERT INTO storage.buckets (id, name, public)
VALUES ('posts', 'posts', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "posts_bucket_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'posts');

CREATE POLICY "posts_bucket_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'posts'
    AND (
      public.has_permission(auth.uid(), 'posts.create')
      OR public.has_permission(auth.uid(), 'posts.publish')
    )
  );

CREATE POLICY "posts_bucket_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'posts'
    AND (
      public.has_permission(auth.uid(), 'posts.create')
      OR public.has_permission(auth.uid(), 'posts.publish')
    )
  );

CREATE POLICY "posts_bucket_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'posts'
    AND public.has_permission(auth.uid(), 'posts.publish')
  );
