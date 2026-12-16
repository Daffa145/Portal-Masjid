-- ============================================================================
-- Migration 0018: Kritik & Saran Jamaah (publik bisa kirim & lihat, admin hanya hapus)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.feedbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

-- Publik dapat membaca dan mengirim kritik & saran
CREATE POLICY "feedbacks_select_public" ON public.feedbacks
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "feedbacks_insert_public" ON public.feedbacks
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(trim(name)) BETWEEN 2 AND 50
    AND char_length(trim(message)) BETWEEN 5 AND 300
  );

-- Admin hanya dapat menghapus (tidak ada policy UPDATE)
CREATE POLICY "feedbacks_delete_admin" ON public.feedbacks
  FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'settings.manage'));
