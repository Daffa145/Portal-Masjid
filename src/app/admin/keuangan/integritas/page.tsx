import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { FinanceNav } from "@/components/admin/finance-nav";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { formatRupiah } from "@/lib/finance/validation";
import { createClient } from "@/lib/supabase/server";

export default async function FinanceIntegrityPage() {
  try {
    await requirePermission(PERMISSIONS.FINANCE_VIEW);
  } catch {
    redirect(adminPath());
  }

  const supabase = await createClient();
  const currentMonth = new Date().toISOString().slice(0, 7);

  const [balRes, transferRes, periodsRes, txMonthsRes] = await Promise.all([
    supabase.rpc("finance_balances"),
    supabase
      .from("finance_transactions")
      .select("transfer_group_id")
      .not("transfer_group_id", "is", null),
    supabase.from("finance_periods").select("month, status"),
    supabase.from("finance_transactions").select("tx_date").eq("status", "aktif"),
  ]);

  const accTotals = new Map<string, number>();
  const fundTotals = new Map<string, number>();

  for (const row of (balRes.data ?? []) as Array<{
    account_id: string;
    fund_id: string;
    balance: number;
  }>) {
    const val = Number(row.balance ?? 0);
    accTotals.set(row.account_id, (accTotals.get(row.account_id) ?? 0) + val);
    fundTotals.set(row.fund_id, (fundTotals.get(row.fund_id) ?? 0) + val);
  }

  const totalAccounts = Array.from(accTotals.values()).reduce((a, b) => a + b, 0);
  const totalFunds = Array.from(fundTotals.values()).reduce((a, b) => a + b, 0);
  const balanceMatched = totalAccounts === totalFunds;

  // Cek transfer yatim (jumlah baris per transfer_group_id != 2)
  const groupCounts = new Map<string, number>();
  for (const row of transferRes.data ?? []) {
    if (row.transfer_group_id) {
      groupCounts.set(row.transfer_group_id, (groupCounts.get(row.transfer_group_id) ?? 0) + 1);
    }
  }
  const orphanTransfers = Array.from(groupCounts.entries()).filter(([, c]) => c !== 2);

  // Cek bulan lampau belum ditutup
  const periodMap = new Map((periodsRes.data ?? []).map((p) => [p.month, p.status]));
  const unclosedPastMonths = Array.from(
    new Set((txMonthsRes.data ?? []).map((t) => String(t.tx_date).slice(0, 7)))
  )
    .filter((m) => m < currentMonth && periodMap.get(m) !== "ditutup")
    .sort();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Pemeriksaan konsistensi saldo akun vs dana, transfer berpasangan, dan status periode.
        </p>
      </div>

      <FinanceNav />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            {balanceMatched ? (
              <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-[var(--status-danger)]" />
            )}
            <span>Akun Kas vs Dana</span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            Total Akun: {formatRupiah(totalAccounts)}
            <br />
            Total Dana: {formatRupiah(totalFunds)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            {orphanTransfers.length === 0 ? (
              <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-[var(--status-danger)]" />
            )}
            <span>Transfer Yatim</span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            {orphanTransfers.length === 0
              ? "Semua transfer berpasangan (2 baris)."
              : `${orphanTransfers.length} transfer tidak berpasangan!`}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            {unclosedPastMonths.length === 0 ? (
              <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-[var(--accent-gold)]" />
            )}
            <span>Periode Lampau Terbuka</span>
          </div>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            {unclosedPastMonths.length === 0
              ? "Semua bulan lampau sudah ditutup."
              : `Belum ditutup: ${unclosedPastMonths.join(", ")}`}
          </p>
        </div>
      </div>
    </div>
  );
}
