-- ============================================================================
-- Migration 0014: Info Donasi (Rekening & QRIS, tanpa pembayaran online)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.donation_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  account_holder TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.donation_qris (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT 'QRIS Masjid',
  image_url TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.donation_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donation_qris ENABLE ROW LEVEL SECURITY;

-- Publik hanya bisa membaca data aktif
CREATE POLICY "donation_accounts_select" ON public.donation_accounts
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    OR public.has_permission(auth.uid(), 'donation.manage')
    OR public.has_permission(auth.uid(), 'finance.view')
  );

CREATE POLICY "donation_accounts_manage" ON public.donation_accounts
  FOR ALL TO authenticated
  USING (
    public.has_permission(auth.uid(), 'donation.manage')
    OR public.has_permission(auth.uid(), 'finance.manage_funds')
  )
  WITH CHECK (
    public.has_permission(auth.uid(), 'donation.manage')
    OR public.has_permission(auth.uid(), 'finance.manage_funds')
  );

CREATE POLICY "donation_qris_select" ON public.donation_qris
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    OR public.has_permission(auth.uid(), 'donation.manage')
    OR public.has_permission(auth.uid(), 'finance.view')
  );

CREATE POLICY "donation_qris_manage" ON public.donation_qris
  FOR ALL TO authenticated
  USING (
    public.has_permission(auth.uid(), 'donation.manage')
    OR public.has_permission(auth.uid(), 'finance.manage_funds')
  )
  WITH CHECK (
    public.has_permission(auth.uid(), 'donation.manage')
    OR public.has_permission(auth.uid(), 'finance.manage_funds')
  );

-- Bucket Storage Publik untuk Gambar QRIS
INSERT INTO storage.buckets (id, name, public)
VALUES ('donation-qris', 'donation-qris', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "donation_qris_bucket_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'donation-qris');

CREATE POLICY "donation_qris_bucket_manage" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'donation-qris'
    AND (
      public.has_permission(auth.uid(), 'donation.manage')
      OR public.has_permission(auth.uid(), 'finance.manage_funds')
    )
  )
  WITH CHECK (
    bucket_id = 'donation-qris'
    AND (
      public.has_permission(auth.uid(), 'donation.manage')
      OR public.has_permission(auth.uid(), 'finance.manage_funds')
    )
  );
