-- Migration 0015: Arahkan menu navbar Berita ke halaman khusus /berita
UPDATE public.site_nav_items
SET href = '/berita'
WHERE key = 'berita';
