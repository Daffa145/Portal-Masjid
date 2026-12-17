-- ============================================================================
-- Migration 0023: Penguatan RLS site_visits (hanya user aktif yang bisa membaca)
-- ============================================================================

DROP POLICY IF EXISTS "site_visits_select_authenticated" ON public.site_visits;
CREATE POLICY "site_visits_select_authenticated"
  ON public.site_visits
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.is_active = true
    )
  );
