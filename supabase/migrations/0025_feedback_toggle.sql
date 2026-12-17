-- Migration 0025: Toggle on/off tampilan Kritik & Saran di portal publik
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS feedback_enabled BOOLEAN NOT NULL DEFAULT true;
