import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { FinanceNav } from "@/components/admin/finance-nav";
import { PrintReportButton } from "@/components/admin/print-report-button";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { formatRupiah } from "@/lib/finance/validation";
import { getSiteSettings } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export default async function FinanceReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  let permissions: Set<string>;
  try {
    const auth = await requirePermission(PERMISSIONS.FINANCE_VIEW);
    permissions = auth.permissions;
  } catch {
    redirect(adminPath());
  }

  const params = await searchParams;
  const month = params.month ?? new Date().toISOString().slice(0, 7);
  const canExport = permissions.has(PERMISSIONS.FINANCE_EXPORT);

  const supabase = await createClient();
  const [settings, txRes] = await Promise.all([
    getSiteSettings(),
    supabase
      .from("finance_transactions")
      .select("id, number, tx_date, direction, kind, amount, internal_note, finance_categories(name), finance_funds(name)")
      .eq("status", "aktif")
      .gte("tx_date", `${month}-01`)
      .lte("tx_date", `${month}-31`)
      .order("tx_date", { ascending: true }),
  ]);

  let totalIn = 0;
  let totalOut = 0;
  const catTotals = new Map<string, { kind: string; total: number }>();

  for (const t of txRes.data ?? []) {
    const amt = Number(t.amount);
    if (t.direction === "masuk") totalIn += amt;
    else totalOut += amt;

    const catName = (t.finance_categories as unknown as { name?: string } | null)?.name ?? "Lainnya";
    const key = `${t.direction}:${catName}`;
    const existing = catTotals.get(key) ?? { kind: t.direction, total: 0 };
    existing.total += amt;
    catTotals.set(key, existing);
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Laporan internal bulanan dan ekspor Excel (CSV) / Cetak PDF.
        </p>
      </div>

      <div className="print:hidden">
        <FinanceNav />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 print:hidden">
        <form method="GET" className="flex items-center gap-2">
          <label className="text-xs font-medium text-[var(--text-secondary)]">Pilih Bulan:</label>
          <input
            name="month"
            type="month"
            defaultValue={month}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary-foreground)]"
          >
            Tampilkan
          </button>
        </form>

        {canExport && (
          <div className="flex items-center gap-2">
            <a
              href={`/api/keuangan/export?month=${month}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Ekspor Excel (CSV)</span>
            </a>
            <PrintReportButton />
          </div>
        )}
      </div>

      {/* Area Laporan (juga untuk Cetak PDF berkop masjid) */}
      <div className="space-y-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
        <div className="border-b border-[var(--border-subtle)] pb-4 text-center">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">{settings.mosque_name}</h2>
          <p className="text-xs text-[var(--text-muted)]">{settings.address}</p>
          <p className="mt-2 text-sm font-semibold text-[var(--accent-primary)]">
            Laporan Keuangan Internal &mdash; Periode {month}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-[var(--border-subtle)] p-4">
            <div className="text-xs text-[var(--text-muted)]">Total Pemasukan</div>
            <div className="mt-1 text-lg font-bold text-[var(--status-success)]">
              +{formatRupiah(totalIn)}
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] p-4">
            <div className="text-xs text-[var(--text-muted)]">Total Pengeluaran</div>
            <div className="mt-1 text-lg font-bold text-[var(--status-danger)]">
              -{formatRupiah(totalOut)}
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] p-4">
            <div className="text-xs text-[var(--text-muted)]">Selisih Bersih Bulan Ini</div>
            <div className="mt-1 text-lg font-bold text-[var(--text-primary)]">
              {formatRupiah(totalIn - totalOut)}
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-[var(--text-primary)]">
            Rincian per Kategori
          </h3>
          <div className="divide-y divide-[var(--border-subtle)] text-sm">
            {Array.from(catTotals.entries()).map(([key, val]) => (
              <div key={key} className="flex items-center justify-between py-2">
                <span className="text-[var(--text-secondary)]">
                  {key.split(":")[1]} ({val.kind === "masuk" ? "Pemasukan" : "Pengeluaran"})
                </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {formatRupiah(val.total)}
                </span>
              </div>
            ))}
            {catTotals.size === 0 && (
              <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                Tidak ada transaksi aktif pada bulan {month}.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
