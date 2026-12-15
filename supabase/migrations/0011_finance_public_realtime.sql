-- ============================================================================
-- Migration 0011: Laporan Keuangan Publik Real-Time (tanpa menunggu tutup/terbit)
-- ============================================================================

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
  WITH all_months AS (
    SELECT DISTINCT to_char(tx_date, 'YYYY-MM') AS m
    FROM public.finance_transactions
    WHERE status = 'aktif'
    UNION
    SELECT month AS m FROM public.finance_periods
  )
  SELECT
    am.m AS month,
    fp.published_at,
    jsonb_build_object(
      'total_in', COALESCE((
        SELECT SUM(amount) FROM public.finance_transactions
        WHERE status = 'aktif' AND direction = 'masuk' AND kind <> 'saldo_awal' AND to_char(tx_date, 'YYYY-MM') = am.m
      ), 0),
      'total_out', COALESCE((
        SELECT SUM(amount) FROM public.finance_transactions
        WHERE status = 'aktif' AND direction = 'keluar' AND to_char(tx_date, 'YYYY-MM') = am.m
      ), 0),
      'end_balance', COALESCE((
        SELECT SUM(balance) FROM public.finance_balances(
          (to_date(am.m || '-01', 'YYYY-MM-DD') + INTERVAL '1 month - 1 day')::DATE
        )
      ), 0)
    ) AS snapshot
  FROM all_months am
  LEFT JOIN public.finance_periods fp ON fp.month = am.m
  ORDER BY am.m DESC;
$$;

CREATE OR REPLACE FUNCTION public.public_finance_report(p_month TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_start_date DATE;
  v_end_date DATE;
  v_prev_balance BIGINT;
  v_saldo_awal_month BIGINT;
  v_total_in BIGINT;
  v_total_out BIGINT;
  v_end_balance BIGINT;
  v_txs JSONB;
BEGIN
  IF p_month !~ '^\d{4}-\d{2}$' THEN
    RETURN NULL;
  END IF;

  v_start_date := to_date(p_month || '-01', 'YYYY-MM-DD');
  v_end_date := (v_start_date + INTERVAL '1 month - 1 day')::DATE;

  SELECT COALESCE(SUM(balance), 0) INTO v_prev_balance
  FROM public.finance_balances((v_start_date - INTERVAL '1 day')::DATE);

  SELECT
    COALESCE(SUM(CASE WHEN direction = 'masuk' AND kind = 'saldo_awal' THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN direction = 'masuk' AND kind <> 'saldo_awal' THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN direction = 'keluar' THEN amount ELSE 0 END), 0)
  INTO v_saldo_awal_month, v_total_in, v_total_out
  FROM public.finance_transactions
  WHERE status = 'aktif' AND to_char(tx_date, 'YYYY-MM') = p_month;

  SELECT COALESCE(SUM(balance), 0) INTO v_end_balance FROM public.finance_balances(v_end_date);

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
    'month', p_month,
    'status', 'realtime',
    'published_at', now(),
    'snapshot', jsonb_build_object(
      'opening_balance', v_prev_balance + v_saldo_awal_month,
      'total_in', v_total_in,
      'total_out', v_total_out,
      'end_balance', v_end_balance
    ),
    'transactions', v_txs
  );
END;
$$;
