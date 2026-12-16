
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS is_welcome_modal BOOLEAN NOT NULL DEFAULT false;
