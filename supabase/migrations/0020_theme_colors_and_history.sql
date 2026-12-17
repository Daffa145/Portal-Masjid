-- ============================================================================
-- Migration 0020: Kustomisasi Warna Tema (Light & Dark Mode) + Riwayat Perubahan
-- ============================================================================

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS theme_colors JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.theme_color_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL DEFAULT 'Perubahan Tema',
  theme_colors JSONB NOT NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.theme_color_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "theme_color_history_select_admin" ON public.theme_color_history
  FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'settings.manage'));

CREATE POLICY "theme_color_history_insert_admin" ON public.theme_color_history
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'settings.manage'));

CREATE POLICY "theme_color_history_delete_admin" ON public.theme_color_history
  FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'settings.manage'));
