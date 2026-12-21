-- ============================================================================
-- Migration 0028: CRUD Jadwal Imam, Khatib & Muadzin + Menu Informasi
-- ============================================================================

INSERT INTO public.permissions (code, module, description)
VALUES ('prayer.manage', 'prayer', 'Mengelola jadwal imam, khatib, dan muadzin')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code = 'prayer.manage'
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS public.jumat_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_date DATE NOT NULL,
  khatib TEXT NOT NULL,
  imam TEXT NOT NULL,
  muadzin TEXT NOT NULL DEFAULT '',
  sermon_title TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jumat_schedules_date ON public.jumat_schedules (schedule_date DESC);

ALTER TABLE public.jumat_schedules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "jumat_schedules_select_public" ON public.jumat_schedules;
CREATE POLICY "jumat_schedules_select_public" ON public.jumat_schedules
  FOR SELECT TO anon, authenticated
  USING (
    is_published = true
    OR public.has_permission(auth.uid(), 'prayer.manage')
  );

DROP POLICY IF EXISTS "jumat_schedules_manage" ON public.jumat_schedules;
CREATE POLICY "jumat_schedules_manage" ON public.jumat_schedules
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'prayer.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'prayer.manage'));

INSERT INTO public.site_nav_items (key, label, href, is_active, sort_order)
VALUES ('jadwal_jumat', 'Jadwal Jumat', '/jadwal-jumat', true, 4)
ON CONFLICT (key) DO UPDATE
SET label = EXCLUDED.label,
    href = EXCLUDED.href;
