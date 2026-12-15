-- ============================================================================
-- Migration 0003: Konten Inti CMS (Posts, Announcements, Events, Gallery, Board, Pages)
-- ============================================================================

-- 1. Tabel posts (Berita & Artikel)
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TIMESTAMPTZ,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tabel announcements (Pengumuman)
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tabel events (Kegiatan & Kajian)
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT true,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tabel gallery (Galeri Foto)
CREATE TABLE IF NOT EXISTS public.gallery (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  image_url TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT true,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Tabel board_members (Struktur Pengurus)
CREATE TABLE IF NOT EXISTS public.board_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  position TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Tabel pages (Halaman Statis, mis. profil & sejarah)
CREATE TABLE IF NOT EXISTS public.pages (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.pages (slug, title, content)
VALUES (
  'profil',
  'Profil & Sejarah Masjid',
  'Masjid ini didirikan sebagai pusat ibadah, dakwah, dan pemberdayaan umat.'
)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;

-- Posts
CREATE POLICY "posts_select" ON public.posts
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    OR public.has_permission(auth.uid(), 'posts.create')
    OR public.has_permission(auth.uid(), 'posts.publish')
  );

CREATE POLICY "posts_insert" ON public.posts
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'posts.create'));

CREATE POLICY "posts_update" ON public.posts
  FOR UPDATE TO authenticated
  USING (
    public.has_permission(auth.uid(), 'posts.create')
    OR public.has_permission(auth.uid(), 'posts.publish')
  );

CREATE POLICY "posts_delete" ON public.posts
  FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'posts.publish'));

-- Announcements
CREATE POLICY "announcements_select" ON public.announcements
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.has_permission(auth.uid(), 'announcements.manage'));

CREATE POLICY "announcements_all" ON public.announcements
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'announcements.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'announcements.manage'));

-- Events
CREATE POLICY "events_select" ON public.events
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.has_permission(auth.uid(), 'events.manage'));

CREATE POLICY "events_all" ON public.events
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'events.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'events.manage'));

-- Gallery
CREATE POLICY "gallery_select" ON public.gallery
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.has_permission(auth.uid(), 'gallery.manage'));

CREATE POLICY "gallery_all" ON public.gallery
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'gallery.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'gallery.manage'));

-- Board Members & Pages
CREATE POLICY "board_members_select" ON public.board_members
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.has_permission(auth.uid(), 'settings.manage'));

CREATE POLICY "board_members_all" ON public.board_members
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'settings.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'settings.manage'));

CREATE POLICY "pages_select" ON public.pages
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "pages_update" ON public.pages
  FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'settings.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'settings.manage'));
