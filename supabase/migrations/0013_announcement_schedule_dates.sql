-- ============================================================================
-- Migration 0013: Jadwal Tanggal Mulai & Selesai Pengumuman
-- ============================================================================

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS starts_at DATE DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS ends_at DATE DEFAULT NULL;
