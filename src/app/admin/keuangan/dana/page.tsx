import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { FinanceNav } from "@/components/admin/finance-nav";
import {
  CreateModalButton,
  DeleteIconButton,
  EditModalButton,
} from "@/components/admin/icon-action-buttons";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  createFundAction,
  deleteFundAction,
  toggleFundAction,
  updateFundAction,
} from "./actions";

function formatRupiah(n: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

const PAGE_SIZE = 5;

export default async function FinanceFundsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  let permissions: Set<string>;
  try {
    const auth = await requirePermission(PERMISSIONS.FINANCE_VIEW);
    permissions = auth.permissions;
  } catch {
    redirect(adminPath());
  }

  const resolvedParams = await searchParams;
  const currentPage = Math.max(1, Number(resolvedParams.page ?? 1) || 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const canManage = permissions.has(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const supabase = await createClient();

  const [fundsRes, balancesRes, txCountsRes] = await Promise.all([
    supabase
      .from("finance_funds")
      .select("id, name, type, description, target_amount, is_active, sort_order", {
        count: "exact",
      })
      .order("sort_order", { ascending: true })
      .range(from, to),
    supabase.rpc("finance_balances"),
    supabase.from("finance_transactions").select("fund_id"),
  ]);

  const totalCount = fundsRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const balanceMap = new Map<string, number>();
  for (const b of (balancesRes.data ?? []) as Array<{ fund_id: string; balance: number }>) {
    balanceMap.set(b.fund_id, (balanceMap.get(b.fund_id) ?? 0) + Number(b.balance ?? 0));
  }

  const usedFundIds = new Set((txCountsRes.data ?? []).map((t) => t.fund_id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Kelola dana umum dan dana terikat (pembangunan, Ramadhan, yatim, dll.). Dana hanya bisa
          ditutup jika saldonya Rp 0.
        </p>
      </div>

      <FinanceNav />

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Daftar Dana</h2>
          {canManage && (
            <CreateModalButton
              buttonLabel="Tambah Dana"
              modalTitle="Tambah Dana Terikat"
              action={createFundAction}
            >
              <input
                name="name"
                required
                placeholder="Nama dana (mis. Dana Pembangunan)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <textarea
                name="description"
                rows={2}
                placeholder="Deskripsi peruntukan dana (opsional)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                name="targetAmount"
                type="number"
                min={1}
                placeholder="Target dana dalam Rupiah (opsional)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                name="sortOrder"
                type="number"
                min={1}
                defaultValue={2}
                placeholder="Urutan"
                className="w-28 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </CreateModalButton>
          )}
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {(fundsRes.data ?? []).map((fund) => {
            const isGeneral = fund.type === "umum";
            const balance = balanceMap.get(fund.id) ?? 0;
            const hasTx = usedFundIds.has(fund.id);

            return (
              <div key={fund.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[var(--text-primary)]">{fund.name}</span>
                    <span className="rounded bg-[var(--accent-gold-soft)] px-2 py-0.5 text-xs font-medium uppercase text-[var(--accent-gold)]">
                      {fund.type}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        fund.is_active
                          ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                          : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                      }`}
                    >
                      {fund.is_active ? "Aktif" : "Ditutup"}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[var(--text-secondary)]">
                    Saldo saat ini: <strong className="text-[var(--text-primary)]">{formatRupiah(balance)}</strong>
                    {fund.target_amount ? ` • Target: ${formatRupiah(fund.target_amount)}` : ""}
                  </div>
                  {fund.description && (
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{fund.description}</p>
                  )}
                </div>

                {canManage && (
                  <div className="flex shrink-0 items-center gap-2">
                    {!isGeneral && (!fund.is_active || balance === 0) && (
                      <form action={toggleFundAction} className="flex items-center">
                        <input type="hidden" name="id" value={fund.id} />
                        <input type="hidden" name="nextActive" value={String(!fund.is_active)} />
                        <ToggleSwitch
                          enabled={fund.is_active}
                          label={fund.is_active ? "Tutup dana" : "Aktifkan dana"}
                        />
                      </form>
                    )}
                    <EditModalButton title="Edit Dana" action={updateFundAction}>
                      <input type="hidden" name="id" value={fund.id} />
                      <input
                        name="name"
                        required
                        defaultValue={fund.name}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                      <textarea
                        name="description"
                        rows={2}
                        defaultValue={fund.description}
                        placeholder="Deskripsi peruntukan"
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                      <input
                        name="targetAmount"
                        type="number"
                        min={1}
                        defaultValue={fund.target_amount ?? ""}
                        placeholder="Target dana (opsional)"
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                      <input
                        name="sortOrder"
                        type="number"
                        defaultValue={fund.sort_order}
                        className="w-28 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </EditModalButton>
                    {!isGeneral && !hasTx && (
                      <form action={deleteFundAction}>
                        <input type="hidden" name="id" value={fund.id} />
                        <DeleteIconButton label={`Hapus ${fund.name}`} />
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <AdminPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          from={from}
          to={to}
          baseHref={adminPath("/keuangan/dana?")}
          itemLabel="dana"
        />
      </div>
    </div>
  );
}
