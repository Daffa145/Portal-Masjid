-- ============================================================================
-- Migration 0004: Koordinat Lokasi Masjid di site_settings
-- ============================================================================

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION DEFAULT NULL;
