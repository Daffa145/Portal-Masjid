-- ============================================================================
-- Migration 0027: CRUD Doa & Dzikir + Permission RBAC doa.manage
-- ============================================================================

INSERT INTO public.permissions (code, module, description)
VALUES ('doa.manage', 'doa', 'Mengelola daftar doa dan dzikir harian')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code = 'doa.manage'
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS public.doa_dzikir (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('doa', 'dzikir')),
  category TEXT NOT NULL DEFAULT 'Umum',
  title TEXT NOT NULL,
  arabic TEXT NOT NULL,
  latin TEXT NOT NULL DEFAULT '',
  translation TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  repeat_count INT,
  sort_order INT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_doa_dzikir_sort ON public.doa_dzikir (sort_order ASC, created_at ASC);

ALTER TABLE public.doa_dzikir ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "doa_dzikir_select_public" ON public.doa_dzikir;
CREATE POLICY "doa_dzikir_select_public" ON public.doa_dzikir
  FOR SELECT TO anon, authenticated
  USING (
    is_published = true
    OR public.has_permission(auth.uid(), 'doa.manage')
  );

DROP POLICY IF EXISTS "doa_dzikir_manage" ON public.doa_dzikir;
CREATE POLICY "doa_dzikir_manage" ON public.doa_dzikir
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'doa.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'doa.manage'));
