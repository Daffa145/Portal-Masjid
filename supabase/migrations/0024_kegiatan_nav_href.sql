-- Migration 0024: Arahkan menu navbar Kegiatan ke halaman khusus /kegiatan
UPDATE public.site_nav_items
SET href = '/kegiatan'
WHERE key = 'kegiatan';
