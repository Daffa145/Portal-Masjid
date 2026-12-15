-- ============================================================================
-- Migration 0006: Durasi Running Text Pengumuman (detik)
-- ============================================================================

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS ticker_duration INT DEFAULT NULL;
