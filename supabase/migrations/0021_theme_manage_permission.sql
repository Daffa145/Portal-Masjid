-- ============================================================================
-- Migration 0021: Izin RBAC Terpisah untuk Tema & Warna (theme.manage)
-- ============================================================================

INSERT INTO public.permissions (code, module, description)
VALUES ('theme.manage', 'theme', 'Mengelola warna tema Light & Dark Mode')
ON CONFLICT (code) DO NOTHING;

-- Berikan izin theme.manage ke role super_admin
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code = 'theme.manage'
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

-- Perbarui RLS theme_color_history agar memakai theme.manage
DROP POLICY IF EXISTS "theme_color_history_select_admin" ON public.theme_color_history;
DROP POLICY IF EXISTS "theme_color_history_insert_admin" ON public.theme_color_history;
DROP POLICY IF EXISTS "theme_color_history_delete_admin" ON public.theme_color_history;

CREATE POLICY "theme_color_history_select_admin" ON public.theme_color_history
  FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'theme.manage'));

CREATE POLICY "theme_color_history_insert_admin" ON public.theme_color_history
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'theme.manage'));

CREATE POLICY "theme_color_history_delete_admin" ON public.theme_color_history
  FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'theme.manage'));

-- Izinkan pemilik izin theme.manage memperbarui site_settings
CREATE POLICY "site_settings_update_theme" ON public.site_settings
  FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'theme.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'theme.manage'));
