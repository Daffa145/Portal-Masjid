-- ============================================================================
-- Migration 0008: Gambar Kegiatan & Kajian (events.image_url + bucket events)
-- ============================================================================

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT NULL;

INSERT INTO storage.buckets (id, name, public)
VALUES ('events', 'events', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "events_bucket_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'events');

CREATE POLICY "events_bucket_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'events'
    AND public.has_permission(auth.uid(), 'events.manage')
  );

CREATE POLICY "events_bucket_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'events'
    AND public.has_permission(auth.uid(), 'events.manage')
  );

CREATE POLICY "events_bucket_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'events'
    AND public.has_permission(auth.uid(), 'events.manage')
  );
