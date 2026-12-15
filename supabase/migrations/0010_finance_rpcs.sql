-- ============================================================================
-- Migration 0010: RPC Atomik Keuangan (Transaksi, Transfer, Void, Periode, Publik)
-- ============================================================================

-- 1. Buat Transaksi Tunggal (pemasukan, pengeluaran, saldo_awal)
CREATE OR REPLACE FUNCTION public.finance_create_transaction(
  p_tx_date DATE,
  p_kind TEXT,
  p_account_id UUID,
  p_fund_id UUID,
  p_category_id UUID,
  p_amount BIGINT,
  p_internal_note TEXT DEFAULT '',
  p_public_note TEXT DEFAULT '',
  p_donor_name TEXT DEFAULT '',
  p_donor_public BOOLEAN DEFAULT false,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_existing_id UUID;
  v_direction TEXT;
  v_prefix TEXT;
  v_number TEXT;
  v_new_id UUID;
  v_cat_kind TEXT;
  v_cat_system BOOLEAN;
BEGIN
  IF v_uid IS NULL OR NOT public.has_permission(v_uid, 'finance.create') THEN
    RAISE EXCEPTION 'Akses ditolak: membutuhkan izin finance.create.';
  END IF;

  IF p_idempotency_key IS NOT NULL AND p_idempotency_key <> '' THEN
    SELECT id INTO v_existing_id FROM public.finance_transactions WHERE idempotency_key = p_idempotency_key;
    IF v_existing_id IS NOT NULL THEN
      RETURN v_existing_id;
    END IF;
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 100000000000 THEN
    RAISE EXCEPTION 'Jumlah transaksi harus antara 1 dan 100.000.000.000.';
  END IF;

  PERFORM public.finance_assert_open_period(p_tx_date);

  -- Kunci advisory per akun & dana untuk mencegah race condition
  PERFORM pg_advisory_xact_lock(hashtext(p_account_id::TEXT));
  PERFORM pg_advisory_xact_lock(hashtext(p_fund_id::TEXT));

  IF NOT EXISTS (SELECT 1 FROM public.finance_accounts WHERE id = p_account_id AND is_active = true) THEN
    RAISE EXCEPTION 'Akun kas tidak ditemukan atau tidak aktif.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.finance_funds WHERE id = p_fund_id AND is_active = true) THEN
    RAISE EXCEPTION 'Dana tidak ditemukan atau tidak aktif.';
  END IF;

  SELECT kind, is_system INTO v_cat_kind, v_cat_system
  FROM public.finance_categories WHERE id = p_category_id AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kategori tidak ditemukan atau tidak aktif.';
  END IF;

  IF p_kind = 'pemasukan' THEN
    v_direction := 'masuk';
    v_prefix := 'KM';
    IF v_cat_kind <> 'masuk' OR v_cat_system THEN
      RAISE EXCEPTION 'Kategori tidak sesuai untuk pemasukan.';
    END IF;
  ELSIF p_kind = 'pengeluaran' THEN
    v_direction := 'keluar';
    v_prefix := 'KK';
    IF v_cat_kind <> 'keluar' THEN
      RAISE EXCEPTION 'Kategori tidak sesuai untuk pengeluaran.';
    END IF;
  ELSIF p_kind = 'saldo_awal' THEN
    v_direction := 'masuk';
    v_prefix := 'SA';
    IF NOT v_cat_system THEN
      RAISE EXCEPTION 'Saldo awal harus menggunakan kategori sistem Saldo Awal.';
    END IF;
  ELSE
    RAISE EXCEPTION 'Jenis transaksi tidak valid: %.', p_kind;
  END IF;

  v_number := public.finance_next_number(v_prefix, p_tx_date);

  INSERT INTO public.finance_transactions (
    number, tx_date, direction, kind, account_id, fund_id, category_id,
    amount, internal_note, public_note, donor_name, donor_public,
    idempotency_key, status, created_by, updated_by
  )
  VALUES (
    v_number, p_tx_date, v_direction, p_kind, p_account_id, p_fund_id, p_category_id,
    p_amount, COALESCE(p_internal_note, ''), COALESCE(p_public_note, ''),
    COALESCE(p_donor_name, ''), COALESCE(p_donor_public, false),
    NULLIF(p_idempotency_key, ''), 'aktif', v_uid, v_uid
  )
  RETURNING id INTO v_new_id;

  IF v_direction = 'keluar' THEN
    PERFORM public.finance_assert_non_negative_running_balance(p_account_id, p_fund_id, p_tx_date);
  END IF;

  RETURN v_new_id;
END;
$$;

-- 2. Transfer Antar Dana (2 baris atomik)
CREATE OR REPLACE FUNCTION public.finance_create_fund_transfer(
  p_tx_date DATE,
  p_account_id UUID,
  p_from_fund_id UUID,
  p_to_fund_id UUID,
  p_amount BIGINT,
  p_reason TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_group_id UUID := gen_random_uuid();
  v_cat_out UUID;
  v_cat_in UUID;
  v_num_out TEXT;
  v_num_in TEXT;
BEGIN
  IF v_uid IS NULL OR NOT public.has_permission(v_uid, 'finance.create') THEN
    RAISE EXCEPTION 'Akses ditolak: membutuhkan izin finance.create.';
  END IF;

  IF p_from_fund_id = p_to_fund_id THEN
    RAISE EXCEPTION 'Dana asal dan dana tujuan harus berbeda.';
  END IF;

  IF p_reason IS NULL OR trim(p_reason) = '' THEN
    RAISE EXCEPTION 'Alasan transfer antar dana wajib diisi.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 100000000000 THEN
    RAISE EXCEPTION 'Jumlah transfer tidak valid.';
  END IF;

  PERFORM public.finance_assert_open_period(p_tx_date);
  PERFORM pg_advisory_xact_lock(hashtext(p_from_fund_id::TEXT));
  PERFORM pg_advisory_xact_lock(hashtext(p_to_fund_id::TEXT));

  SELECT id INTO v_cat_out FROM public.finance_categories WHERE kind = 'keluar' AND name = 'Lainnya' LIMIT 1;
  SELECT id INTO v_cat_in FROM public.finance_categories WHERE kind = 'masuk' AND name = 'Lainnya' LIMIT 1;

  v_num_out := public.finance_next_number('TD', p_tx_date);
  v_num_in := public.finance_next_number('TD', p_tx_date);

  INSERT INTO public.finance_transactions (
    number, tx_date, direction, kind, account_id, fund_id, category_id,
    amount, internal_note, public_note, transfer_group_id, status, created_by, updated_by
  ) VALUES
  (
    v_num_out, p_tx_date, 'keluar', 'transfer_dana', p_account_id, p_from_fund_id, v_cat_out,
    p_amount, p_reason, p_reason, v_group_id, 'aktif', v_uid, v_uid
  ),
  (
    v_num_in, p_tx_date, 'masuk', 'transfer_dana', p_account_id, p_to_fund_id, v_cat_in,
    p_amount, p_reason, p_reason, v_group_id, 'aktif', v_uid, v_uid
  );

  PERFORM public.finance_assert_non_negative_running_balance(p_account_id, p_from_fund_id, p_tx_date);

  RETURN v_group_id;
END;
$$;

-- 3. Transfer Antar Akun Kas (2 baris atomik)
CREATE OR REPLACE FUNCTION public.finance_create_account_transfer(
  p_tx_date DATE,
  p_from_account_id UUID,
  p_to_account_id UUID,
  p_fund_id UUID,
  p_amount BIGINT,
  p_note TEXT DEFAULT ''
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_group_id UUID := gen_random_uuid();
  v_cat_out UUID;
  v_cat_in UUID;
  v_num_out TEXT;
  v_num_in TEXT;
BEGIN
  IF v_uid IS NULL OR NOT public.has_permission(v_uid, 'finance.create') THEN
    RAISE EXCEPTION 'Akses ditolak: membutuhkan izin finance.create.';
  END IF;

  IF p_from_account_id = p_to_account_id THEN
    RAISE EXCEPTION 'Akun asal dan akun tujuan harus berbeda.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 100000000000 THEN
    RAISE EXCEPTION 'Jumlah transfer tidak valid.';
  END IF;

  PERFORM public.finance_assert_open_period(p_tx_date);
  PERFORM pg_advisory_xact_lock(hashtext(p_from_account_id::TEXT));
  PERFORM pg_advisory_xact_lock(hashtext(p_to_account_id::TEXT));

  SELECT id INTO v_cat_out FROM public.finance_categories WHERE kind = 'keluar' AND name = 'Lainnya' LIMIT 1;
  SELECT id INTO v_cat_in FROM public.finance_categories WHERE kind = 'masuk' AND name = 'Lainnya' LIMIT 1;

  v_num_out := public.finance_next_number('TA', p_tx_date);
  v_num_in := public.finance_next_number('TA', p_tx_date);

  INSERT INTO public.finance_transactions (
    number, tx_date, direction, kind, account_id, fund_id, category_id,
    amount, internal_note, public_note, transfer_group_id, status, created_by, updated_by
  ) VALUES
  (
    v_num_out, p_tx_date, 'keluar', 'transfer_akun', p_from_account_id, p_fund_id, v_cat_out,
    p_amount, COALESCE(p_note, ''), COALESCE(p_note, ''), v_group_id, 'aktif', v_uid, v_uid
  ),
  (
    v_num_in, p_tx_date, 'masuk', 'transfer_akun', p_to_account_id, p_fund_id, v_cat_in,
    p_amount, COALESCE(p_note, ''), COALESCE(p_note, ''), v_group_id, 'aktif', v_uid, v_uid
  );

  PERFORM public.finance_assert_non_negative_running_balance(p_from_account_id, p_fund_id, p_tx_date);

  RETURN v_group_id;
END;
$$;

-- 4. Void Transaksi (dengan alasan wajib, termasuk pasangan transfer)
CREATE OR REPLACE FUNCTION public.finance_void_transaction(
  p_tx_id UUID,
  p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_tx public.finance_transactions%ROWTYPE;
  v_rec RECORD;
BEGIN
  IF v_uid IS NULL OR NOT public.has_permission(v_uid, 'finance.void') THEN
    RAISE EXCEPTION 'Akses ditolak: membutuhkan izin finance.void.';
  END IF;

  IF p_reason IS NULL OR trim(p_reason) = '' THEN
    RAISE EXCEPTION 'Alasan pembatalan (void) wajib diisi.';
  END IF;

  SELECT * INTO v_tx FROM public.finance_transactions WHERE id = p_tx_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan.';
  END IF;

  IF v_tx.status = 'void' THEN
    RAISE EXCEPTION 'Transaksi sudah berstatus void.';
  END IF;

  PERFORM public.finance_assert_open_period(v_tx.tx_date);

  IF v_tx.transfer_group_id IS NOT NULL THEN
    UPDATE public.finance_transactions
    SET status = 'void', void_reason = p_reason, void_by = v_uid, void_at = now(), updated_by = v_uid, updated_at = now()
    WHERE transfer_group_id = v_tx.transfer_group_id;

    FOR v_rec IN
      SELECT account_id, fund_id, tx_date FROM public.finance_transactions WHERE transfer_group_id = v_tx.transfer_group_id
    LOOP
      PERFORM public.finance_assert_non_negative_running_balance(v_rec.account_id, v_rec.fund_id, v_rec.tx_date);
    END LOOP;
  ELSE
    UPDATE public.finance_transactions
    SET status = 'void', void_reason = p_reason, void_by = v_uid, void_at = now(), updated_by = v_uid, updated_at = now()
    WHERE id = p_tx_id;

    PERFORM public.finance_assert_non_negative_running_balance(v_tx.account_id, v_tx.fund_id, v_tx.tx_date);
  END IF;
END;
$$;

-- 5. Tutup & Buka Kembali Periode Bulanan
CREATE OR REPLACE FUNCTION public.finance_close_period(p_month TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_prev_month TEXT;
  v_prev_status TEXT;
  v_end_date DATE;
  v_total_in BIGINT;
  v_total_out BIGINT;
  v_end_balance BIGINT;
  v_snapshot JSONB;
BEGIN
  IF v_uid IS NULL OR NOT public.has_permission(v_uid, 'finance.close_period') THEN
    RAISE EXCEPTION 'Akses ditolak: membutuhkan izin finance.close_period.';
  END IF;

  v_end_date := (to_date(p_month || '-01', 'YYYY-MM-DD') + INTERVAL '1 month - 1 day')::DATE;
  v_prev_month := to_char(to_date(p_month || '-01', 'YYYY-MM-DD') - INTERVAL '1 month', 'YYYY-MM');

  -- Jika ada transaksi pada bulan sebelumnya, bulan sebelumnya harus sudah ditutup
  IF EXISTS (SELECT 1 FROM public.finance_transactions WHERE status = 'aktif' AND to_char(tx_date, 'YYYY-MM') = v_prev_month) THEN
    SELECT status INTO v_prev_status FROM public.finance_periods WHERE month = v_prev_month;
    IF COALESCE(v_prev_status, 'terbuka') <> 'ditutup' THEN
      RAISE EXCEPTION 'Periode sebelumnya (%) harus ditutup terlebih dahulu.', v_prev_month;
    END IF;
  END IF;

  SELECT
    COALESCE(SUM(CASE WHEN direction = 'masuk' THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN direction = 'keluar' THEN amount ELSE 0 END), 0)
  INTO v_total_in, v_total_out
  FROM public.finance_transactions
  WHERE status = 'aktif' AND to_char(tx_date, 'YYYY-MM') = p_month;

  SELECT COALESCE(SUM(balance), 0) INTO v_end_balance FROM public.finance_balances(v_end_date);

  v_snapshot := jsonb_build_object(
    'total_in', v_total_in,
    'total_out', v_total_out,
    'end_balance', v_end_balance,
    'opening_balance', v_end_balance - v_total_in + v_total_out
  );

  INSERT INTO public.finance_periods (month, status, closed_by, closed_at, snapshot)
  VALUES (p_month, 'ditutup', v_uid, now(), v_snapshot)
  ON CONFLICT (month)
  DO UPDATE SET status = 'ditutup', closed_by = v_uid, closed_at = now(), snapshot = v_snapshot;
END;
$$;

CREATE OR REPLACE FUNCTION public.finance_reopen_period(p_month TEXT, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT public.has_permission(v_uid, 'finance.close_period') THEN
    RAISE EXCEPTION 'Akses ditolak: membutuhkan izin finance.close_period.';
  END IF;

  IF p_reason IS NULL OR trim(p_reason) = '' THEN
    RAISE EXCEPTION 'Alasan membuka kembali periode wajib diisi.';
  END IF;

  UPDATE public.finance_periods
  SET status = 'terbuka', is_published = false
  WHERE month = p_month;
END;
$$;

-- 6. Daftar Bulan Terbit untuk Publik (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.public_list_published_months()
RETURNS TABLE (
  month TEXT,
  published_at TIMESTAMPTZ,
  snapshot JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT month, published_at, snapshot
  FROM public.finance_periods
  WHERE is_published = true
  ORDER BY month DESC;
$$;
