import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { FinanceNav } from "@/components/admin/finance-nav";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { formatRupiah } from "@/lib/finance/validation";
import { createClient } from "@/lib/supabase/server";
import { closePeriodAction, reopenPeriodAction, togglePublishPeriodAction } from "./actions";

export default async function FinancePeriodsPage() {
  let permissions: Set<string>;
  try {
    const auth = await requirePermission(PERMISSIONS.FINANCE_VIEW);
    permissions = auth.permissions;
  } catch {
    redirect(adminPath());
  }

  const canClose = permissions.has(PERMISSIONS.FINANCE_CLOSE_PERIOD);
  const canPublish = permissions.has(PERMISSIONS.FINANCE_PUBLISH);
  const supabase = await createClient();

  const [periodsRes, txMonthsRes] = await Promise.all([
    supabase.from("finance_periods").select("*").order("month", { ascending: false }),
    supabase.from("finance_transactions").select("tx_date").eq("status", "aktif"),
  ]);

  const periodMap = new Map((periodsRes.data ?? []).map((p) => [p.month, p]));
  const monthSet = new Set<string>();
  for (const p of periodsRes.data ?? []) monthSet.add(p.month);
  for (const t of txMonthsRes.data ?? []) monthSet.add(String(t.tx_date).slice(0, 7));

  const currentYm = new Date().toISOString().slice(0, 7);
  monthSet.add(currentYm);
  const months = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Tutup periode bulanan untuk mengunci transaksi dan terbitkan laporan ke website publik.
        </p>
      </div>

      <FinanceNav />

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <h2 className="border-b border-[var(--border-subtle)] pb-4 text-base font-semibold text-[var(--text-primary)]">
          Daftar Periode Bulanan
        </h2>

        <div className="divide-y divide-[var(--border-subtle)]">
          {months.map((m) => {
            const p = periodMap.get(m);
            const isClosed = p?.status === "ditutup";
            const isPublished = p?.is_published === true;
            const snap = p?.snapshot as { total_in?: number; total_out?: number; end_balance?: number } | null;

            return (
              <div key={m} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-[var(--text-primary)]">
                      {m}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        isClosed
                          ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                          : "bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]"
                      }`}
                    >
                      {isClosed ? "Ditutup" : "Terbuka"}
                    </span>
                    {isPublished && (
                      <span className="rounded-full bg-[var(--accent-primary)]/15 px-2.5 py-0.5 text-xs font-medium text-[var(--accent-primary)]">
                        Terbit di Publik
                      </span>
                    )}
                  </div>
                  {snap && (
                    <div className="mt-1 text-xs text-[var(--text-muted)]">
                      Masuk: {formatRupiah(snap.total_in ?? 0)} &bull; Keluar:{" "}
                      {formatRupiah(snap.total_out ?? 0)} &bull; Saldo Akhir:{" "}
                      {formatRupiah(snap.end_balance ?? 0)}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {canClose && !isClosed && (
                    <form action={closePeriodAction}>
                      <input type="hidden" name="month" value={m} />
                      <button
                        type="submit"
                        className="rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)]"
                      >
                        Tutup Periode
                      </button>
                    </form>
                  )}

                  {canClose && isClosed && (
                    <form action={reopenPeriodAction} className="flex items-center gap-1.5">
                      <input type="hidden" name="month" value={m} />
                      <input
                        name="reason"
                        required
                        placeholder="Alasan buka kembali..."
                        className="w-40 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                      />
                      <button
                        type="submit"
                        className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                      >
                        Buka Kembali
                      </button>
                    </form>
                  )}

                  {canPublish && isClosed && (
                    <form action={togglePublishPeriodAction} className="flex items-center gap-2">
                      <input type="hidden" name="month" value={m} />
                      <input type="hidden" name="nextPublish" value={String(!isPublished)} />
                      <span className="text-xs text-[var(--text-secondary)]">Publik</span>
                      <ToggleSwitch
                        enabled={isPublished}
                        label={isPublished ? "Tarik dari publik" : "Terbitkan ke publik"}
                      />
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
