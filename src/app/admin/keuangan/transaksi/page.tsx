import { adminPath } from "@/lib/paths";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { FinanceNav } from "@/components/admin/finance-nav";
import { TransactionModalButton } from "@/components/admin/transaction-modal-button";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { formatRupiah } from "@/lib/finance/validation";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 5;

export default async function FinanceTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; kind?: string; status?: string; q?: string }>;
}) {
  let permissions: Set<string>;
  try {
    const auth = await requirePermission(PERMISSIONS.FINANCE_VIEW);
    permissions = auth.permissions;
  } catch {
    redirect(adminPath());
  }

  const params = await searchParams;
  const currentPage = Math.max(1, Number(params.page ?? 1) || 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const kindFilter = params.kind ?? "";
  const statusFilter = params.status ?? "";
  const qFilter = (params.q ?? "").trim();

  const canCreate = permissions.has(PERMISSIONS.FINANCE_CREATE);
  const supabase = await createClient();

  let query = supabase
    .from("finance_transactions")
    .select(
      "id, number, tx_date, direction, kind, amount, status, internal_note, finance_accounts(name), finance_funds(name), finance_categories(name)",
      { count: "exact" }
    )
    .order("tx_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (kindFilter) query = query.eq("kind", kindFilter);
  if (statusFilter) query = query.eq("status", statusFilter);
  if (qFilter) query = query.or(`number.ilike.%${qFilter}%,internal_note.ilike.%${qFilter}%`);

  const { data: txs, count } = await query.range(from, to);
  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const [accRes, fundRes, catRes, balRes] = canCreate
    ? await Promise.all([
        supabase.from("finance_accounts").select("id, name").eq("is_active", true).order("sort_order"),
        supabase.from("finance_funds").select("id, name").eq("is_active", true).order("sort_order"),
        supabase
          .from("finance_categories")
          .select("id, name, kind, is_system")
          .eq("is_active", true)
          .order("sort_order"),
        supabase.rpc("finance_balances"),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const fundBalances: Record<string, number> = {};
  for (const row of (balRes.data ?? []) as Array<{ fund_id: string; balance: number }>) {
    fundBalances[row.fund_id] = (fundBalances[row.fund_id] ?? 0) + Number(row.balance ?? 0);
  }

  const queryPrefix = `${adminPath("/keuangan/transaksi")}?${new URLSearchParams({
    ...(kindFilter ? { kind: kindFilter } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(qFilter ? { q: qFilter } : {}),
  }).toString()}${kindFilter || statusFilter || qFilter ? "&" : ""}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Daftar transaksi pemasukan, pengeluaran, transfer, dan saldo awal.
        </p>
      </div>

      <FinanceNav />

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Daftar Transaksi</h2>
          {canCreate && (
            <TransactionModalButton
              accounts={accRes.data ?? []}
              funds={fundRes.data ?? []}
              categories={
                (catRes.data ?? []) as Array<{
                  id: string;
                  name: string;
                  kind: "masuk" | "keluar";
                  is_system: boolean;
                }>
              }
              fundBalances={fundBalances}
            />
          )}
        </div>

        {/* Filter */}
        <form method="GET" className="grid gap-3 sm:grid-cols-4">
          <input
            name="q"
            defaultValue={qFilter}
            placeholder="Cari nomor atau keterangan..."
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <select
            name="kind"
            defaultValue={kindFilter}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="">Semua Jenis</option>
            <option value="pemasukan">Pemasukan</option>
            <option value="pengeluaran">Pengeluaran</option>
            <option value="transfer_dana">Transfer Dana</option>
            <option value="transfer_akun">Transfer Akun</option>
            <option value="saldo_awal">Saldo Awal</option>
          </select>
          <select
            name="status"
            defaultValue={statusFilter}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)]"
          >
            <option value="">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="void">Void</option>
          </select>
          <button
            type="submit"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            Filter
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-3 py-2.5">Nomor &amp; Tanggal</th>
                <th className="px-3 py-2.5">Akun &amp; Dana</th>
                <th className="px-3 py-2.5">Kategori</th>
                <th className="px-3 py-2.5 text-right">Jumlah</th>
                <th className="px-3 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {(txs ?? []).map((tx) => {
                const isVoid = tx.status === "void";
                const acc = tx.finance_accounts as unknown as { name?: string } | null;
                const fund = tx.finance_funds as unknown as { name?: string } | null;
                const cat = tx.finance_categories as unknown as { name?: string } | null;

                return (
                  <tr key={tx.id} className={isVoid ? "opacity-60" : ""}>
                    <td className="px-3 py-2.5">
                      <Link
                        href={adminPath(`/keuangan/transaksi/${tx.id}`)}
                        className={`font-mono text-xs font-semibold text-[var(--accent-primary)] hover:underline ${
                          isVoid ? "line-through" : ""
                        }`}
                      >
                        {tx.number}
                      </Link>
                      <div className="text-xs text-[var(--text-muted)]">{tx.tx_date}</div>
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      <div className="font-medium text-[var(--text-primary)]">{acc?.name ?? "-"}</div>
                      <div className="text-[var(--text-muted)]">{fund?.name ?? "-"}</div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[var(--text-secondary)]">
                      {cat?.name ?? "-"}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-semibold ${
                        isVoid
                          ? "line-through text-[var(--text-muted)]"
                          : tx.direction === "masuk"
                            ? "text-[var(--status-success)]"
                            : "text-[var(--status-danger)]"
                      }`}
                    >
                      {tx.direction === "masuk" ? "+" : "-"}
                      {formatRupiah(tx.amount)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          isVoid
                            ? "bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
                            : "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                        }`}
                      >
                        {isVoid ? "Void" : "Aktif"}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {(!txs || txs.length === 0) && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-sm text-[var(--text-muted)]">
                    Belum ada transaksi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <AdminPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          from={from}
          to={to}
          baseHref={queryPrefix}
          itemLabel="transaksi"
        />
      </div>
    </div>
  );
}
