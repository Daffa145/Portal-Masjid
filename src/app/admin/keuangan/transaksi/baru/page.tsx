import { adminPath } from "@/lib/paths";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { FinanceNav } from "@/components/admin/finance-nav";
import { TransactionForm } from "@/components/admin/transaction-form";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export default async function NewFinanceTransactionPage() {
  try {
    await requirePermission(PERMISSIONS.FINANCE_CREATE);
  } catch {
    redirect(adminPath("/keuangan/transaksi"));
  }

  const supabase = await createClient();
  const [accRes, fundRes, catRes, balRes] = await Promise.all([
    supabase
      .from("finance_accounts")
      .select("id, name")
      .eq("is_active", true)
      .order("sort_order"),
    supabase.from("finance_funds").select("id, name").eq("is_active", true).order("sort_order"),
    supabase
      .from("finance_categories")
      .select("id, name, kind, is_system")
      .eq("is_active", true)
      .order("sort_order"),
    supabase.rpc("finance_balances"),
  ]);

  const fundBalances: Record<string, number> = {};
  for (const row of (balRes.data ?? []) as Array<{ fund_id: string; balance: number }>) {
    fundBalances[row.fund_id] = (fundBalances[row.fund_id] ?? 0) + Number(row.balance ?? 0);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Catat transaksi baru (pemasukan, pengeluaran, transfer, atau saldo awal).
        </p>
      </div>

      <FinanceNav />

      <div>
        <Link
          href={adminPath("/keuangan/transaksi")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Daftar Transaksi</span>
        </Link>
      </div>

      <TransactionForm
        accounts={accRes.data ?? []}
        funds={fundRes.data ?? []}
        categories={(catRes.data ?? []) as Array<{ id: string; name: string; kind: "masuk" | "keluar"; is_system: boolean }>}
        fundBalances={fundBalances}
      />
    </div>
  );
}
