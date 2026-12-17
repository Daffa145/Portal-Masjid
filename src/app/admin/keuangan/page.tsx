import { adminPath } from "@/lib/paths";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { FinanceNav } from "@/components/admin/finance-nav";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { formatRupiah } from "@/lib/finance/validation";
import { createClient } from "@/lib/supabase/server";

export default async function AdminFinanceDashboardPage() {
  try {
    await requirePermission(PERMISSIONS.FINANCE_VIEW);
  } catch {
    redirect(adminPath());
  }

  const supabase = await createClient();
  const currentMonth = new Date().toISOString().slice(0, 7);

  const [accRes, fundRes, balRes, monthTxRes, recentTxRes, periodsRes] = await Promise.all([
    supabase.from("finance_accounts").select("id, name, type").eq("is_active", true).order("sort_order"),
    supabase
      .from("finance_funds")
      .select("id, name, type, target_amount")
      .eq("is_active", true)
      .order("sort_order"),
    supabase.rpc("finance_balances"),
    supabase
      .from("finance_transactions")
      .select("direction, amount, tx_date")
      .eq("status", "aktif")
      .gte("tx_date", `${currentMonth}-01`),
    supabase
      .from("finance_transactions")
      .select("id, number, tx_date, direction, amount, kind")
      .eq("status", "aktif")
      .order("tx_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("finance_periods").select("month, status"),
  ]);

  const accBalances = new Map<string, number>();
  const fundBalances = new Map<string, number>();
  let totalSaldo = 0;

  for (const row of (balRes.data ?? []) as Array<{
    account_id: string;
    fund_id: string;
    balance: number;
  }>) {
    const val = Number(row.balance ?? 0);
    totalSaldo += val;
    accBalances.set(row.account_id, (accBalances.get(row.account_id) ?? 0) + val);
    fundBalances.set(row.fund_id, (fundBalances.get(row.fund_id) ?? 0) + val);
  }

  let monthIn = 0;
  let monthOut = 0;
  for (const t of monthTxRes.data ?? []) {
    if (t.direction === "masuk") monthIn += Number(t.amount);
    else monthOut += Number(t.amount);
  }

  const periodMap = new Map((periodsRes.data ?? []).map((p) => [p.month, p.status]));
  const hasUnclosedPastMonth = Array.from(periodMap.entries()).some(
    ([m, st]) => m < currentMonth && st !== "ditutup"
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Dashboard ringkas saldo kas, dana, dan arus kas bulan {currentMonth}.
        </p>
      </div>

      <FinanceNav />

      {hasUnclosedPastMonth && (
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] px-4 py-3 text-xs font-medium text-[var(--accent-gold)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Ada periode bulan lampau yang belum ditutup.{" "}
            <Link href={adminPath("/keuangan/periode")} className="underline">
              Kelola Periode
            </Link>
          </span>
        </div>
      )}

      {/* Ringkasan Utama */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Total Saldo Masjid
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--accent-primary)]">
            {formatRupiah(totalSaldo)}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Pemasukan Bulan Ini
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--status-success)]">
            +{formatRupiah(monthIn)}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Pengeluaran Bulan Ini
          </div>
          <div className="mt-2 text-2xl font-bold text-[var(--status-danger)]">
            -{formatRupiah(monthOut)}
          </div>
        </div>
      </div>

      {/* Saldo per Akun & per Dana */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <h2 className="border-b border-[var(--border-subtle)] pb-3 text-base font-semibold text-[var(--text-primary)]">
            Saldo per Akun Kas
          </h2>
          <div className="divide-y divide-[var(--border-subtle)] text-sm">
            {(accRes.data ?? []).map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5">
                <span className="text-[var(--text-primary)]">{a.name}</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {formatRupiah(accBalances.get(a.id) ?? 0)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <h2 className="border-b border-[var(--border-subtle)] pb-3 text-base font-semibold text-[var(--text-primary)]">
            Saldo per Dana
          </h2>
          <div className="divide-y divide-[var(--border-subtle)] text-sm">
            {(fundRes.data ?? []).map((f) => {
              const bal = fundBalances.get(f.id) ?? 0;
              const pct =
                f.target_amount && f.target_amount > 0
                  ? Math.min(100, Math.round((bal / f.target_amount) * 100))
                  : null;
              return (
                <div key={f.id} className="space-y-1.5 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-primary)]">{f.name}</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatRupiah(bal)}
                    </span>
                  </div>
                  {pct !== null && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-right text-[11px] text-[var(--text-muted)]">
                        {pct}% dari target {formatRupiah(f.target_amount!)}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Transaksi Terbaru */}
      <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Transaksi Terbaru</h2>
          <Link
            href={adminPath("/keuangan/transaksi")}
            className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Lihat Semua &rarr;
          </Link>
        </div>
        <div className="divide-y divide-[var(--border-subtle)] text-sm">
          {(recentTxRes.data ?? []).map((t) => (
            <Link
              key={t.id}
              href={adminPath(`/keuangan/transaksi/${t.id}`)}
              className="flex items-center justify-between py-2.5 hover:opacity-80"
            >
              <div>
                <span className="font-mono text-xs font-semibold text-[var(--accent-primary)]">
                  {t.number}
                </span>
                <span className="ml-2 text-xs text-[var(--text-muted)]">
                  {t.tx_date} &bull; {t.kind}
                </span>
              </div>
              <span
                className={`font-semibold ${
                  t.direction === "masuk"
                    ? "text-[var(--status-success)]"
                    : "text-[var(--status-danger)]"
                }`}
              >
                {t.direction === "masuk" ? "+" : "-"}
                {formatRupiah(t.amount)}
              </span>
            </Link>
          ))}
          {(!recentTxRes.data || recentTxRes.data.length === 0) && (
            <p className="py-4 text-center text-xs text-[var(--text-muted)]">
              Belum ada transaksi.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
