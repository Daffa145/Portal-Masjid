-- ============================================================================
-- Migration 0002: Pengaturan Situs & Modul Logo (site_settings, site_logos)
-- ============================================================================

-- 1. Tabel site_settings (single-row, id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  mosque_name TEXT NOT NULL DEFAULT 'Masjid Raya Al-Ikhlas',
  tagline TEXT NOT NULL DEFAULT 'Pusat Ibadah, Dakwah, dan Pemberdayaan Umat',
  address TEXT NOT NULL DEFAULT 'Jl. Contoh No. 1, Indonesia',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  social_links JSONB NOT NULL DEFAULT '{"instagram":"","youtube":"","facebook":""}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.site_settings (/*  */id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. Tabel site_logos
CREATE TABLE IF NOT EXISTS public.site_logos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_key TEXT NOT NULL,
  variant TEXT NOT NULL CHECK (variant IN ('light', 'dark', 'default')),
  file_path TEXT NOT NULL,
  public_url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  width INT,
  height INT,
  mime_type TEXT NOT NULL,
  file_size INT NOT NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (slot_key, variant)
);

-- 3. RLS site_settings & site_logos
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_logos ENABLE ROW LEVEL SECURITY;

-- Publik dapat membaca identitas situs dan logo
CREATE POLICY "site_settings_select_public" ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "site_settings_update" ON public.site_settings
  FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'settings.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'settings.manage'));

CREATE POLICY "site_logos_select_public" ON public.site_logos
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "site_logos_insert" ON public.site_logos
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'logos.manage'));

CREATE POLICY "site_logos_update" ON public.site_logos
  FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'logos.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'logos.manage'));

CREATE POLICY "site_logos_delete" ON public.site_logos
  FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'logos.manage'));

-- 4. Storage Bucket untuk Logo
INSERT INTO storage.buckets (id, name, public)
VALUES ('site-logos', 'site-logos', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "site_logos_bucket_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'site-logos');

CREATE POLICY "site_logos_bucket_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'site-logos'
    AND public.has_permission(auth.uid(), 'logos.manage')
  );

CREATE POLICY "site_logos_bucket_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'site-logos'
    AND public.has_permission(auth.uid(), 'logos.manage')
  );

CREATE POLICY "site_logos_bucket_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'site-logos'
    AND public.has_permission(auth.uid(), 'logos.manage')
  );
