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
  createCategoryAction,
  deleteCategoryAction,
  toggleCategoryAction,
  updateCategoryAction,
} from "./actions";

const PAGE_SIZE = 5;

export default async function FinanceCategoriesPage({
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

  const [catsRes, txCountsRes] = await Promise.all([
    supabase
      .from("finance_categories")
      .select("id, name, kind, is_system, is_active, sort_order", { count: "exact" })
      .order("kind", { ascending: true })
      .order("sort_order", { ascending: true })
      .range(from, to),
    supabase.from("finance_transactions").select("category_id"),
  ]);

  const totalCount = catsRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const usedCatIds = new Set((txCountsRes.data ?? []).map((t) => t.category_id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Kelola kategori pemasukan dan pengeluaran. Kategori yang sudah dipakai transaksi hanya
          dapat dinonaktifkan.
        </p>
      </div>

      <FinanceNav />

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Daftar Kategori</h2>
          {canManage && (
            <CreateModalButton
              buttonLabel="Tambah Kategori"
              modalTitle="Tambah Kategori Keuangan"
              action={createCategoryAction}
            >
              <input
                name="name"
                required
                placeholder="Nama kategori"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <select
                name="kind"
                defaultValue="masuk"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="masuk">Pemasukan</option>
                <option value="keluar">Pengeluaran</option>
              </select>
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
          {(catsRes.data ?? []).map((cat) => {
            const hasTx = usedCatIds.has(cat.id);
            return (
              <div key={cat.id} className="flex items-center justify-between gap-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-[var(--text-primary)]">{cat.name}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium uppercase ${
                      cat.kind === "masuk"
                        ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                        : "bg-[var(--status-danger-bg)] text-[var(--status-danger)]"
                    }`}
                  >
                    {cat.kind === "masuk" ? "Pemasukan" : "Pengeluaran"}
                  </span>
                  {cat.is_system && (
                    <span className="rounded bg-[var(--accent-gold-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent-gold)]">
                      Sistem
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      cat.is_active
                        ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                        : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                    }`}
                  >
                    {cat.is_active ? "Aktif" : "Nonaktif"}
                  </span>
                </div>

                {canManage && !cat.is_system && (
                  <div className="flex shrink-0 items-center gap-2">
                    <form action={toggleCategoryAction} className="flex items-center">
                      <input type="hidden" name="id" value={cat.id} />
                      <input type="hidden" name="nextActive" value={String(!cat.is_active)} />
                      <ToggleSwitch
                        enabled={cat.is_active}
                        label={cat.is_active ? "Nonaktifkan kategori" : "Aktifkan kategori"}
                      />
                    </form>
                    <EditModalButton title="Edit Kategori" action={updateCategoryAction}>
                      <input type="hidden" name="id" value={cat.id} />
                      <input
                        name="name"
                        required
                        defaultValue={cat.name}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                      <input
                        name="sortOrder"
                        type="number"
                        defaultValue={cat.sort_order}
                        className="w-28 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </EditModalButton>
                    {!hasTx && (
                      <form action={deleteCategoryAction}>
                        <input type="hidden" name="id" value={cat.id} />
                        <DeleteIconButton label={`Hapus ${cat.name}`} />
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
          baseHref={adminPath("/keuangan/kategori?")}
          itemLabel="kategori"
        />
      </div>
    </div>
  );
}
