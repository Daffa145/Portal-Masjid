ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'artikel'
  CHECK (category IN ('artikel', 'berita'));
