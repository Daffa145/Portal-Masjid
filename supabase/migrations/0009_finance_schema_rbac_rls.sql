-- ============================================================================
-- Migration 0009: Modul Keuangan Masjid (Sub-tahap 6.1)
-- Skema, Seed, Fungsi Saldo & Transaksi Atomik, RLS, dan Izin RBAC
-- ============================================================================

-- 1. Tambah izin RBAC modul keuangan
INSERT INTO public.permissions (code, module, description) VALUES
  ('finance.view', 'finance', 'Melihat dashboard, transaksi, dan laporan internal keuangan'),
  ('finance.create', 'finance', 'Membuat transaksi pemasukan, pengeluaran, dan transfer'),
  ('finance.edit', 'finance', 'Mengubah transaksi pada periode terbuka'),
  ('finance.void', 'finance', 'Membatalkan transaksi dengan alasan (void)'),
  ('finance.export', 'finance', 'Ekspor laporan keuangan ke PDF dan Excel'),
  ('finance.manage_funds', 'finance', 'Mengelola akun kas, dana, dan kategori keuangan'),
  ('finance.close_period', 'finance', 'Menutup dan membuka kembali periode bulanan'),
  ('finance.publish', 'finance', 'Menerbitkan atau menarik laporan keuangan publik')
ON CONFLICT (code) DO NOTHING;

-- Berikan semua izin keuangan ke super_admin dan bendahara
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.module = 'finance'
WHERE r.name IN ('super_admin', 'bendahara')
ON CONFLICT DO NOTHING;

-- 2. Tabel Master: Akun Kas
CREATE TABLE IF NOT EXISTS public.finance_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('tunai', 'bank', 'lainnya')),
  bank_name TEXT NOT NULL DEFAULT '',
  account_number TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tabel Master: Dana (Umum & Terikat)
CREATE TABLE IF NOT EXISTS public.finance_funds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('umum', 'terikat')),
  description TEXT NOT NULL DEFAULT '',
  target_amount BIGINT CHECK (target_amount IS NULL OR target_amount > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Proteksi Dana Umum tidak bisa dihapus atau dinonaktifkan
CREATE OR REPLACE FUNCTION public.protect_general_fund()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD.type = 'umum' THEN
    RAISE EXCEPTION 'Dana Umum tidak dapat dihapus.';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.type = 'umum' AND NEW.is_active = false THEN
    RAISE EXCEPTION 'Dana Umum tidak dapat dinonaktifkan.';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_general_fund ON public.finance_funds;
CREATE TRIGGER trg_protect_general_fund
  BEFORE UPDATE OR DELETE ON public.finance_funds
  FOR EACH ROW EXECUTE FUNCTION public.protect_general_fund();

-- 4. Tabel Master: Kategori
CREATE TABLE IF NOT EXISTS public.finance_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('masuk', 'keluar')),
  is_system BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (name, kind)
);

-- 5. Tabel Periode Bulanan
CREATE TABLE IF NOT EXISTS public.finance_periods (
  month TEXT PRIMARY KEY CHECK (month ~ '^\d{4}-\d{2}$'),
  status TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka', 'ditutup')),
  closed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  closed_at TIMESTAMPTZ,
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  snapshot JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Tabel Sequence Nomor Transaksi
CREATE TABLE IF NOT EXISTS public.finance_sequences (
  prefix TEXT NOT NULL,
  month TEXT NOT NULL,
  last_number INT NOT NULL DEFAULT 0,
  PRIMARY KEY (prefix, month)
);

-- 7. Tabel Transaksi Keuangan (tanpa hapus permanen)
CREATE TABLE IF NOT EXISTS public.finance_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number TEXT NOT NULL UNIQUE,
  tx_date DATE NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('masuk', 'keluar')),
  kind TEXT NOT NULL CHECK (kind IN ('pemasukan', 'pengeluaran', 'transfer_dana', 'transfer_akun', 'saldo_awal')),
  account_id UUID NOT NULL REFERENCES public.finance_accounts(id),
  fund_id UUID NOT NULL REFERENCES public.finance_funds(id),
  category_id UUID NOT NULL REFERENCES public.finance_categories(id),
  amount BIGINT NOT NULL CHECK (amount > 0 AND amount <= 100000000000),
  internal_note TEXT NOT NULL DEFAULT '',
  public_note TEXT NOT NULL DEFAULT '',
  donor_name TEXT NOT NULL DEFAULT '',
  donor_public BOOLEAN NOT NULL DEFAULT false,
  transfer_group_id UUID,
  idempotency_key TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'aktif' CHECK (status IN ('aktif', 'void')),
  void_reason TEXT,
  void_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  void_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_finance_tx_date ON public.finance_transactions (tx_date DESC);
CREATE INDEX IF NOT EXISTS idx_finance_tx_account ON public.finance_transactions (account_id);
CREATE INDEX IF NOT EXISTS idx_finance_tx_fund ON public.finance_transactions (fund_id);
CREATE INDEX IF NOT EXISTS idx_finance_tx_status ON public.finance_transactions (status);

-- Larang DELETE permanen pada finance_transactions
CREATE OR REPLACE FUNCTION public.prevent_finance_transaction_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Transaksi keuangan tidak dapat dihapus permanen. Gunakan fitur void.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_finance_transaction_delete ON public.finance_transactions;
CREATE TRIGGER trg_prevent_finance_transaction_delete
  BEFORE DELETE ON public.finance_transactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_finance_transaction_delete();

-- 8. Tabel Lampiran Bukti Transaksi (Privat)
CREATE TABLE IF NOT EXISTS public.finance_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES public.finance_transactions(id) ON DELETE RESTRICT,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INT NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Fungsi Generator Nomor Transaksi Atomik
CREATE OR REPLACE FUNCTION public.finance_next_number(p_prefix TEXT, p_date DATE)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ym TEXT := to_char(p_date, 'YYYYMM');
  v_seq INT;
BEGIN
  INSERT INTO public.finance_sequences (prefix, month, last_number)
  VALUES (p_prefix, v_ym, 1)
  ON CONFLICT (prefix, month)
  DO UPDATE SET last_number = public.finance_sequences.last_number + 1
  RETURNING last_number INTO v_seq;

  RETURN p_prefix || '-' || v_ym || '-' || lpad(v_seq::TEXT, 4, '0');
END;
$$;

-- 10. Fungsi Perhitungan Saldo (per Akun dan Dana)
CREATE OR REPLACE FUNCTION public.finance_balances(p_as_of DATE DEFAULT NULL)
RETURNS TABLE (
  account_id UUID,
  fund_id UUID,
  balance BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    t.account_id,
    t.fund_id,
    COALESCE(SUM(CASE WHEN t.direction = 'masuk' THEN t.amount ELSE -t.amount END), 0)::BIGINT AS balance
  FROM public.finance_transactions t
  WHERE t.status = 'aktif'
    AND (p_as_of IS NULL OR t.tx_date <= p_as_of)
  GROUP BY t.account_id, t.fund_id;
$$;

-- 11. Fungsi Validasi Periode Terbuka
CREATE OR REPLACE FUNCTION public.finance_assert_open_period(p_date DATE)
RETURNS VOID
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_month TEXT := to_char(p_date, 'YYYY-MM');
  v_status TEXT;
BEGIN
  IF p_date > (now() AT TIME ZONE 'Asia/Jakarta')::DATE THEN
    RAISE EXCEPTION 'Tanggal transaksi tidak boleh di masa depan.';
  END IF;

  SELECT status INTO v_status FROM public.finance_periods WHERE month = v_month;
  IF v_status = 'ditutup' THEN
    RAISE EXCEPTION 'Periode % sudah ditutup dan tidak dapat diubah.', v_month;
  END IF;
END;
$$;

-- 12. Fungsi Validasi Saldo Berjalan (tidak boleh negatif pada tanggal transaksi & sesudahnya)
CREATE OR REPLACE FUNCTION public.finance_assert_non_negative_running_balance(
  p_account_id UUID,
  p_fund_id UUID,
  p_from_date DATE
)
RETURNS VOID
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_min_account BIGINT;
  v_min_fund BIGINT;
BEGIN
  -- Cek saldo berjalan akun
  WITH daily AS (
    SELECT tx_date, SUM(CASE WHEN direction = 'masuk' THEN amount ELSE -amount END) AS delta
    FROM public.finance_transactions
    WHERE status = 'aktif' AND account_id = p_account_id
    GROUP BY tx_date
  ),
  running AS (
    SELECT tx_date, SUM(delta) OVER (ORDER BY tx_date) AS bal
    FROM daily
  )
  SELECT MIN(bal) INTO v_min_account FROM running WHERE tx_date >= p_from_date;

  IF COALESCE(v_min_account, 0) < 0 THEN
    RAISE EXCEPTION 'Saldo akun kas menjadi negatif (Rp %).', v_min_account;
  END IF;

  -- Cek saldo berjalan dana
  WITH daily AS (
    SELECT tx_date, SUM(CASE WHEN direction = 'masuk' THEN amount ELSE -amount END) AS delta
    FROM public.finance_transactions
    WHERE status = 'aktif' AND fund_id = p_fund_id
    GROUP BY tx_date
  ),
  running AS (
    SELECT tx_date, SUM(delta) OVER (ORDER BY tx_date) AS bal
    FROM daily
  )
  SELECT MIN(bal) INTO v_min_fund FROM running WHERE tx_date >= p_from_date;

  IF COALESCE(v_min_fund, 0) < 0 THEN
    RAISE EXCEPTION 'Saldo dana menjadi negatif (Rp %).', v_min_fund;
  END IF;
END;
$$;

-- 13. Fungsi Publik Laporan Bulanan (SECURITY DEFINER, hanya bulan terbit)
CREATE OR REPLACE FUNCTION public.public_finance_report(p_month TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_period public.finance_periods%ROWTYPE;
  v_txs JSONB;
BEGIN
  SELECT * INTO v_period FROM public.finance_periods WHERE month = p_month AND is_published = true;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', t.id,
      'tx_date', t.tx_date,
      'direction', t.direction,
      'kind', t.kind,
      'amount', t.amount,
      'category_name', c.name,
      'fund_name', f.name,
      'public_note', t.public_note,
      'donor_display', CASE
        WHEN t.kind = 'pemasukan' AND t.donor_public = true AND t.donor_name <> '' THEN t.donor_name
        WHEN t.kind = 'pemasukan' THEN 'Hamba Allah'
        ELSE NULL
      END
    ) ORDER BY t.tx_date ASC, t.created_at ASC
  ), '[]'::jsonb) INTO v_txs
  FROM public.finance_transactions t
  JOIN public.finance_categories c ON c.id = t.category_id
  JOIN public.finance_funds f ON f.id = t.fund_id
  WHERE t.status = 'aktif'
    AND to_char(t.tx_date, 'YYYY-MM') = p_month;

  RETURN jsonb_build_object(
    'month', v_period.month,
    'status', v_period.status,
    'published_at', v_period.published_at,
    'snapshot', v_period.snapshot,
    'transactions', v_txs
  );
END;
$$;

-- ============================================================================
-- 14. Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.finance_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_funds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_attachments ENABLE ROW LEVEL SECURITY;

-- Master data (accounts, funds, categories): baca finance.view, kelola finance.manage_funds
CREATE POLICY "finance_accounts_select" ON public.finance_accounts
  FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), 'finance.view'));
CREATE POLICY "finance_accounts_manage" ON public.finance_accounts
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'finance.manage_funds'))
  WITH CHECK (public.has_permission(auth.uid(), 'finance.manage_funds'));

CREATE POLICY "finance_funds_select" ON public.finance_funds
  FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), 'finance.view'));
CREATE POLICY "finance_funds_manage" ON public.finance_funds
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'finance.manage_funds'))
  WITH CHECK (public.has_permission(auth.uid(), 'finance.manage_funds'));

CREATE POLICY "finance_categories_select" ON public.finance_categories
  FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), 'finance.view'));
CREATE POLICY "finance_categories_manage" ON public.finance_categories
  FOR ALL TO authenticated
  USING (public.has_permission(auth.uid(), 'finance.manage_funds'))
  WITH CHECK (public.has_permission(auth.uid(), 'finance.manage_funds'));

-- Periods
CREATE POLICY "finance_periods_select" ON public.finance_periods
  FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), 'finance.view'));
CREATE POLICY "finance_periods_manage" ON public.finance_periods
  FOR ALL TO authenticated
  USING (
    public.has_permission(auth.uid(), 'finance.close_period')
    OR public.has_permission(auth.uid(), 'finance.publish')
  )
  WITH CHECK (
    public.has_permission(auth.uid(), 'finance.close_period')
    OR public.has_permission(auth.uid(), 'finance.publish')
  );

-- Transactions (tanpa DELETE)
CREATE POLICY "finance_transactions_select" ON public.finance_transactions
  FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), 'finance.view'));
CREATE POLICY "finance_transactions_insert" ON public.finance_transactions
  FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'finance.create'));
CREATE POLICY "finance_transactions_update" ON public.finance_transactions
  FOR UPDATE TO authenticated
  USING (
    public.has_permission(auth.uid(), 'finance.edit')
    OR public.has_permission(auth.uid(), 'finance.void')
  )
  WITH CHECK (
    public.has_permission(auth.uid(), 'finance.edit')
    OR public.has_permission(auth.uid(), 'finance.void')
  );

-- Attachments
CREATE POLICY "finance_attachments_select" ON public.finance_attachments
  FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), 'finance.view'));
CREATE POLICY "finance_attachments_insert" ON public.finance_attachments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_permission(auth.uid(), 'finance.create')
    OR public.has_permission(auth.uid(), 'finance.edit')
  );

-- Bucket Storage Privat untuk Bukti Transaksi
INSERT INTO storage.buckets (id, name, public)
VALUES ('finance-attachments', 'finance-attachments', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "finance_attachments_bucket_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'finance-attachments'
    AND public.has_permission(auth.uid(), 'finance.view')
  );

CREATE POLICY "finance_attachments_bucket_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'finance-attachments'
    AND (
      public.has_permission(auth.uid(), 'finance.create')
      OR public.has_permission(auth.uid(), 'finance.edit')
    )
  );

-- ============================================================================
-- 15. Seed Data Awal (Akun Kas, Dana Umum, dan Kategori)
-- ============================================================================
INSERT INTO public.finance_accounts (name, type, sort_order)
VALUES ('Kas Tunai', 'tunai', 1)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.finance_funds (name, type, description, sort_order)
VALUES (
  'Dana Umum (Operasional)',
  'umum',
  'Dana operasional rutin masjid yang tidak terikat peruntukan khusus.',
  1
)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.finance_categories (name, kind, is_system, sort_order) VALUES
  ('Infaq Jumat', 'masuk', false, 1),
  ('Donasi Umum', 'masuk', false, 2),
  ('Donasi Kegiatan', 'masuk', false, 3),
  ('Wakaf', 'masuk', false, 4),
  ('Hasil Usaha', 'masuk', false, 5),
  ('Saldo Awal', 'masuk', true, 6),
  ('Lainnya', 'masuk', false, 7),
  ('Listrik dan Air', 'keluar', false, 1),
  ('Honor dan Gaji', 'keluar', false, 2),
  ('Kebersihan', 'keluar', false, 3),
  ('Perawatan', 'keluar', false, 4),
  ('Kegiatan', 'keluar', false, 5),
  ('Pembangunan', 'keluar', false, 6),
  ('Operasional', 'keluar', false, 7),
  ('Lainnya', 'keluar', false, 8)
ON CONFLICT (name, kind) DO NOTHING;
