-- ============================================================================
-- Migration 0012: Pengaturan Aktif/Nonaktif Menu Navbar Publik
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.site_nav_items (
  key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0
);

ALTER TABLE public.site_nav_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "site_nav_items_select_public" ON public.site_nav_items
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "site_nav_items_manage" ON public.site_nav_items
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'settings.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'settings.manage'));

INSERT INTO public.site_nav_items (key, label, href, is_active, sort_order) VALUES
  ('beranda', 'Beranda', '/', true, 1),
  ('profil', 'Profil', '/profil', true, 2),
  ('kegiatan', 'Kegiatan', '/#kegiatan', true, 3),
  ('berita', 'Berita', '/#berita', true, 4),
  ('galeri', 'Galeri', '/galeri', true, 5),
  ('keuangan', 'Keuangan', '/laporan-keuangan', true, 6),
  ('kontak', 'Kontak', '/#kontak', true, 7)
ON CONFLICT (key) DO NOTHING;
