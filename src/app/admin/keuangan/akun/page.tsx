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
  createAccountAction,
  deleteAccountAction,
  toggleAccountAction,
  updateAccountAction,
} from "./actions";

const PAGE_SIZE = 5;

export default async function FinanceAccountsPage({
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

  const [accountsRes, txCountsRes] = await Promise.all([
    supabase
      .from("finance_accounts")
      .select("id, name, type, bank_name, account_number, is_active, sort_order", {
        count: "exact",
      })
      .order("sort_order", { ascending: true })
      .range(from, to),
    supabase.from("finance_transactions").select("account_id"),
  ]);

  const totalCount = accountsRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const usedAccountIds = new Set((txCountsRes.data ?? []).map((t) => t.account_id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Kelola akun kas (tunai, rekening bank, atau dompet digital).
        </p>
      </div>

      <FinanceNav />

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Daftar Akun Kas</h2>
          {canManage && (
            <CreateModalButton
              buttonLabel="Tambah Akun"
              modalTitle="Tambah Akun Kas"
              action={createAccountAction}
            >
              <input
                name="name"
                required
                placeholder="Nama akun (mis. Kas Tunai / Bank BSI)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <select
                name="type"
                defaultValue="tunai"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="tunai">Tunai</option>
                <option value="bank">Bank</option>
                <option value="lainnya">Lainnya</option>
              </select>
              <input
                name="bankName"
                placeholder="Nama bank (opsional)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                name="accountNumber"
                placeholder="Nomor rekening (opsional, privat)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                name="sortOrder"
                type="number"
                min={1}
                defaultValue={1}
                placeholder="Urutan"
                className="w-28 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </CreateModalButton>
          )}
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {(accountsRes.data ?? []).map((acc) => {
            const hasTx = usedAccountIds.has(acc.id);
            return (
              <div key={acc.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[var(--text-primary)]">{acc.name}</span>
                    <span className="rounded bg-[var(--bg-secondary)] px-2 py-0.5 text-xs uppercase text-[var(--text-secondary)]">
                      {acc.type}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        acc.is_active
                          ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                          : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                      }`}
                    >
                      {acc.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  {(acc.bank_name || acc.account_number) && (
                    <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {[acc.bank_name, acc.account_number].filter(Boolean).join(" • ")}
                    </div>
                  )}
                </div>

                {canManage && (
                  <div className="flex shrink-0 items-center gap-2">
                    <form action={toggleAccountAction} className="flex items-center">
                      <input type="hidden" name="id" value={acc.id} />
                      <input type="hidden" name="nextActive" value={String(!acc.is_active)} />
                      <ToggleSwitch
                        enabled={acc.is_active}
                        label={acc.is_active ? "Nonaktifkan akun" : "Aktifkan akun"}
                      />
                    </form>
                    <EditModalButton title="Edit Akun Kas" action={updateAccountAction}>
                      <input type="hidden" name="id" value={acc.id} />
                      <input
                        name="name"
                        required
                        defaultValue={acc.name}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                      <select
                        name="type"
                        defaultValue={acc.type}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      >
                        <option value="tunai">Tunai</option>
                        <option value="bank">Bank</option>
                        <option value="lainnya">Lainnya</option>
                      </select>
                      <input
                        name="bankName"
                        defaultValue={acc.bank_name}
                        placeholder="Nama bank"
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                      <input
                        name="accountNumber"
                        defaultValue={acc.account_number}
                        placeholder="Nomor rekening"
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                      <input
                        name="sortOrder"
                        type="number"
                        defaultValue={acc.sort_order}
                        className="w-28 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </EditModalButton>
                    {!hasTx && (
                      <form action={deleteAccountAction}>
                        <input type="hidden" name="id" value={acc.id} />
                        <DeleteIconButton label={`Hapus ${acc.name}`} />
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
          baseHref={adminPath("/keuangan/akun?")}
          itemLabel="akun"
        />
      </div>
    </div>
  );
}
