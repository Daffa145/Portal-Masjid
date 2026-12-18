-- Migration 0026: Hapus menu navbar Kontak dan ganti dengan halaman Doa & Dzikir (/doa)
DELETE FROM public.site_nav_items WHERE key = 'kontak';

INSERT INTO public.site_nav_items (key, label, href, is_active, sort_order)
VALUES ('doa', 'Doa & Dzikir', '/doa', true, 7)
ON CONFLICT (key) DO UPDATE
SET label = EXCLUDED.label,
    href = EXCLUDED.href,
    sort_order = EXCLUDED.sort_order;
