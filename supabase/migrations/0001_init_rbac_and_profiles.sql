-- ============================================================================
-- Migration 0001: Fondasi Auth, Profiles, RBAC Dinamis, dan Activity Logs
-- ============================================================================

-- 1. Tabel profiles (terhubung ke auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger otomatis membuat profile saat user baru dibuat di auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Tabel roles
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tabel permissions (format: modul.aksi)
CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  module TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tabel role_permissions (matriks role x izin)
CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

-- 5. Tabel user_roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

-- 6. Tabel activity_logs
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_actor_id ON public.activity_logs (actor_id);

-- 7. Fungsi SQL has_permission(uid, perm_code) untuk RLS & verifikasi
CREATE OR REPLACE FUNCTION public.has_permission(uid UUID, perm_code TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    JOIN public.role_permissions rp ON rp.role_id = ur.role_id
    JOIN public.permissions perm ON perm.id = rp.permission_id
    WHERE ur.user_id = uid
      AND p.is_active = true
      AND perm.code = perm_code
  );
$$;

-- 8. Perlindungan Super Admin di level database
-- 8a. Role super_admin tidak dapat dihapus
CREATE OR REPLACE FUNCTION public.prevent_super_admin_role_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.name = 'super_admin' OR OLD.is_system = true THEN
    RAISE EXCEPTION 'Role sistem super_admin tidak dapat dihapus.';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_super_admin_role_delete ON public.roles;
CREATE TRIGGER trg_prevent_super_admin_role_delete
  BEFORE DELETE ON public.roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_super_admin_role_delete();

-- 8b. Izin role super_admin tidak dapat dikurangi
CREATE OR REPLACE FUNCTION public.prevent_super_admin_perm_removal()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_role_name TEXT;
BEGIN
  SELECT name INTO v_role_name FROM public.roles WHERE id = OLD.role_id;
  IF v_role_name = 'super_admin' THEN
    RAISE EXCEPTION 'Izin pada role super_admin tidak dapat dikurangi.';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_super_admin_perm_removal ON public.role_permissions;
CREATE TRIGGER trg_prevent_super_admin_perm_removal
  BEFORE DELETE ON public.role_permissions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_super_admin_perm_removal();

-- 8c. Selalu ada minimal satu super_admin aktif
CREATE OR REPLACE FUNCTION public.prevent_last_super_admin_removal()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_role_name TEXT;
  v_remaining INT;
BEGIN
  SELECT name INTO v_role_name FROM public.roles WHERE id = OLD.role_id;
  IF v_role_name = 'super_admin' THEN
    SELECT COUNT(*) INTO v_remaining
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.role_id = OLD.role_id
      AND ur.user_id <> OLD.user_id
      AND p.is_active = true;

    IF v_remaining < 1 THEN
      RAISE EXCEPTION 'Harus selalu ada minimal satu super_admin aktif.';
    END IF;
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_last_super_admin_removal ON public.user_roles;
CREATE TRIGGER trg_prevent_last_super_admin_removal
  BEFORE DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_last_super_admin_removal();

-- ============================================================================
-- 9. Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: user bisa lihat profil sendiri, atau pemegang users.manage / rbac.manage
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.has_permission(auth.uid(), 'users.manage')
    OR public.has_permission(auth.uid(), 'rbac.manage')
  );

CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    id = auth.uid()
    OR public.has_permission(auth.uid(), 'users.manage')
  )
  WITH CHECK (
    id = auth.uid()
    OR public.has_permission(auth.uid(), 'users.manage')
  );

-- Roles: semua authenticated user bisa baca untuk UI, tulis hanya rbac.manage
CREATE POLICY "roles_select" ON public.roles
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "roles_insert" ON public.roles
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'rbac.manage'));

CREATE POLICY "roles_update" ON public.roles
  FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'rbac.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'rbac.manage'));

CREATE POLICY "roles_delete" ON public.roles
  FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'rbac.manage'));

-- Permissions: baca untuk authenticated
CREATE POLICY "permissions_select" ON public.permissions
  FOR SELECT TO authenticated
  USING (true);

-- Role Permissions: baca untuk authenticated, tulis hanya rbac.manage
CREATE POLICY "role_permissions_select" ON public.role_permissions
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "role_permissions_insert" ON public.role_permissions
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'rbac.manage'));

CREATE POLICY "role_permissions_delete" ON public.role_permissions
  FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'rbac.manage'));

-- User Roles: user bisa baca miliknya sendiri atau pemegang rbac.manage / users.manage
CREATE POLICY "user_roles_select" ON public.user_roles
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_permission(auth.uid(), 'rbac.manage')
    OR public.has_permission(auth.uid(), 'users.manage')
  );

CREATE POLICY "user_roles_insert" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_permission(auth.uid(), 'rbac.manage')
    OR public.has_permission(auth.uid(), 'users.manage')
  );

CREATE POLICY "user_roles_delete" ON public.user_roles
  FOR DELETE TO authenticated
  USING (
    public.has_permission(auth.uid(), 'rbac.manage')
    OR public.has_permission(auth.uid(), 'users.manage')
  );

-- Activity Logs: baca hanya rbac.manage / users.manage, insert oleh authenticated
CREATE POLICY "activity_logs_select" ON public.activity_logs
  FOR SELECT TO authenticated
  USING (
    public.has_permission(auth.uid(), 'rbac.manage')
    OR public.has_permission(auth.uid(), 'users.manage')
  );

CREATE POLICY "activity_logs_insert" ON public.activity_logs
  FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

-- ============================================================================
-- 10. Seed Role & Permissions Awal
-- ============================================================================
INSERT INTO public.roles (name, description, is_system) VALUES
  ('super_admin', 'Akses penuh termasuk manajemen RBAC, pengguna, logo, dan pengaturan situs', true),
  ('admin_konten', 'Mengelola berita, pengumuman, kegiatan, galeri, halaman, dan info donasi', false),
  ('bendahara', 'Mengelola informasi rekening dan QRIS donasi', false),
  ('editor', 'Menulis draf konten tanpa hak menerbitkan', false)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.permissions (code, module, description) VALUES
  ('posts.create', 'posts', 'Membuat dan mengedit draf berita/artikel'),
  ('posts.publish', 'posts', 'Menerbitkan dan mengarsipkan berita/artikel'),
  ('announcements.manage', 'announcements', 'Mengelola pengumuman masjid'),
  ('events.manage', 'events', 'Mengelola jadwal kegiatan dan kajian'),
  ('gallery.manage', 'gallery', 'Mengelola galeri foto masjid'),
  ('donation.manage', 'donation', 'Mengelola rekening dan QRIS donasi'),
  ('logos.manage', 'logos', 'Mengelola slot logo website dan portal'),
  ('settings.manage', 'settings', 'Mengelola identitas dan pengaturan situs'),
  ('prayer.manage', 'prayer', 'Mengelola koordinat peta dan jadwal sholat'),
  ('users.manage', 'users', 'Mengelola daftar pengguna admin'),
  ('rbac.manage', 'rbac', 'Mengelola role, matriks izin, dan penetapan role')
ON CONFLICT (code) DO NOTHING;

-- super_admin mendapatkan semua izin
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

-- admin_konten
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN (
  'posts.create', 'posts.publish', 'announcements.manage',
  'events.manage', 'gallery.manage', 'donation.manage'
)
WHERE r.name = 'admin_konten'
ON CONFLICT DO NOTHING;

-- bendahara
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN ('donation.manage')
WHERE r.name = 'bendahara'
ON CONFLICT DO NOTHING;

-- editor (hanya buat draf, tidak bisa publish)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN ('posts.create')
WHERE r.name = 'editor'
ON CONFLICT DO NOTHING;
