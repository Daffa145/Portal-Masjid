-- Migration 0019: Arahkan menu navbar Kontak ke halaman khusus /kontak
UPDATE public.site_nav_items
SET href = '/kontak'
WHERE key = 'kontak';
