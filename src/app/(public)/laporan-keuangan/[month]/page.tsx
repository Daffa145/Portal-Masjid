import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Landmark, Wallet } from "lucide-react";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { formatRupiah } from "@/lib/finance/validation";
import { requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const date = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(date.getTime())) return ym;
  return date.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

interface PublicTx {
  id: string;
  tx_date: string;
  direction: "masuk" | "keluar";
  kind: string;
  amount: number;
  category_name: string;
  fund_name: string;
  public_note: string;
  donor_display: string | null;
}

const PAGE_SIZE = 5;

export default async function PublicFinanceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ month: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  await requirePublicNavActive("keuangan");
  const [{ month }, sp] = await Promise.all([params, searchParams]);
  const currentPage = Math.max(1, Number(sp.page ?? 1) || 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const supabase = await createClient();

  const { data } = await supabase.rpc("public_finance_report", { p_month: month });
  if (!data) notFound();

  const report = data as {
    month: string;
    snapshot: {
      opening_balance?: number;
      total_in?: number;
      total_out?: number;
      end_balance?: number;
    } | null;
    transactions: PublicTx[];
  };

  const txs = report.transactions ?? [];
  const totalCount = txs.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const pagedTxs = txs.slice(from, to + 1);
  const fundMap = new Map<string, { in: number; out: number }>();
  const catMap = new Map<string, { direction: string; total: number }>();

  for (const t of txs) {
    const f = fundMap.get(t.fund_name) ?? { in: 0, out: 0 };
    if (t.direction === "masuk") f.in += t.amount;
    else f.out += t.amount;
    fundMap.set(t.fund_name, f);

    const key = `${t.direction}:${t.category_name}`;
    const c = catMap.get(key) ?? { direction: t.direction, total: 0 };
    c.total += t.amount;
    catMap.set(key, c);
  }

  return (
    <div className="pb-16">
      {/* Header Banner */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14] dark:opacity-[0.07]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23b47b2b' stroke-width='1'%3E%3Cpath d='M30 0l8.7 21.3L60 30l-21.3 8.7L30 60l-8.7-21.3L0 30l21.3-8.7z'/%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="relative mx-auto max-w-5xl space-y-3 px-4 sm:px-6">
          <Link
            href="/laporan-keuangan"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-xs transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Daftar Laporan</span>
          </Link>
          <div className="pt-1">
            <span className="inline-block rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
              Transparansi Keuangan
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Laporan Keuangan {formatMonthLabel(report.month)}
            </h1>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-8 max-w-5xl space-y-8 px-4 sm:px-6">
        {/* Ringkasan (2x2 di HP/Tab Mini, 4 kolom di Desktop) */}
        {report.snapshot && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Saldo Awal</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
                  <Wallet className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 text-base font-bold text-[var(--text-primary)] sm:text-lg">
                {formatRupiah(report.snapshot.opening_balance ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Total Pemasukan</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--status-success-bg)] text-[var(--status-success)]">
                  <ArrowDownLeft className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 text-base font-bold text-[var(--status-success)] sm:text-lg">
                +{formatRupiah(report.snapshot.total_in ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Total Pengeluaran</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--status-danger-bg)] text-[var(--status-danger)]">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 text-base font-bold text-[var(--status-danger)] sm:text-lg">
                -{formatRupiah(report.snapshot.total_out ?? 0)}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/8 p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--accent-primary)]">Saldo Akhir</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                  <Landmark className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2 text-base font-bold text-[var(--accent-primary)] sm:text-lg">
                {formatRupiah(report.snapshot.end_balance ?? 0)}
              </div>
            </div>
          </div>
        )}

      {/* Rincian per Dana & Kategori */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
          <h2 className="border-b border-[var(--border-subtle)] pb-3 text-base font-bold text-[var(--text-primary)]">
            Rincian per Dana
          </h2>
          <div className="max-h-48 divide-y divide-[var(--border-subtle)] overflow-y-auto text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {Array.from(fundMap.entries()).map(([name, val]) => (
              <div key={name} className="flex items-center justify-between py-2.5">
                <span className="font-medium text-[var(--text-primary)]">{name}</span>
                <div className="text-right text-xs">
                  <div className="text-[var(--status-success)]">+{formatRupiah(val.in)}</div>
                  <div className="text-[var(--status-danger)]">-{formatRupiah(val.out)}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
          <h2 className="border-b border-[var(--border-subtle)] pb-3 text-base font-bold text-[var(--text-primary)]">
            Rincian per Kategori
          </h2>
          <div className="max-h-48 divide-y divide-[var(--border-subtle)] overflow-y-auto text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {Array.from(catMap.entries()).map(([key, val]) => (
              <div key={key} className="flex items-center justify-between py-2.5">
                <span className="text-[var(--text-secondary)]">{key.split(":")[1]}</span>
                <span
                  className={`font-semibold ${
                    val.direction === "masuk"
                      ? "text-[var(--status-success)]"
                      : "text-[var(--status-danger)]"
                  }`}
                >
                  {val.direction === "masuk" ? "+" : "-"}
                  {formatRupiah(val.total)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Daftar Transaksi Publik */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="border-b border-[var(--border-subtle)] px-6 py-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Rincian Transaksi</h2>
        </div>
        <div className="max-h-96 overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Dana &amp; Kategori</th>
                <th className="px-4 py-3">Keterangan / Donatur</th>
                <th className="px-4 py-3 text-right">Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {pagedTxs.map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3 text-xs text-[var(--text-muted)]">{t.tx_date}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-medium text-[var(--text-primary)]">{t.fund_name}</div>
                    <div className="text-[var(--text-muted)]">{t.category_name}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                    <div>{t.public_note || "-"}</div>
                    {t.donor_display && (
                      <div className="text-[var(--text-muted)]">Donatur: {t.donor_display}</div>
                    )}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-semibold ${
                      t.direction === "masuk"
                        ? "text-[var(--status-success)]"
                        : "text-[var(--status-danger)]"
                    }`}
                  >
                    {t.direction === "masuk" ? "+" : "-"}
                    {formatRupiah(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-6 pb-4">
          <AdminPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={totalCount}
            from={from}
            to={to}
            baseHref={`/laporan-keuangan/${month}?`}
            itemLabel="transaksi"
          />
        </div>
      </section>
      </div>
    </div>
  );
}
