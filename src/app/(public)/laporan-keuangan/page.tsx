import Link from "next/link";
import { ArrowRight, Calendar, TrendingDown, TrendingUp, Wallet } from "lucide-react";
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

export default async function PublicFinanceListPage() {
  await requirePublicNavActive("keuangan");
  const supabase = await createClient();
  const { data: months } = await supabase.rpc("public_list_published_months");

  const list = (months ?? []) as Array<{
    month: string;
    published_at: string;
    snapshot: { total_in?: number; total_out?: number; end_balance?: number } | null;
  }>;

  const latest = list[0];
  const latestIn = latest?.snapshot?.total_in ?? 0;
  const latestOut = latest?.snapshot?.total_out ?? 0;
  const latestBalance = latest?.snapshot?.end_balance ?? 0;

  const gridCols =
    list.length === 1
      ? "grid-cols-1"
      : list.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div>
      {/* Header Banner */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] dark:bg-gradient-to-b dark:from-[#0b1f1a] dark:via-[#0e2922] dark:to-[#0b1412] dark:text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14] dark:opacity-[0.07]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23b47b2b' stroke-width='1'%3E%3Cpath d='M30 0l8.7 21.3L60 30l-21.3 8.7L30 60l-8.7-21.3L0 30l21.3-8.7z'/%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="relative mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-16">
          <span className="inline-block rounded-full border border-[var(--accent-gold)]/30 bg-[var(--accent-gold-soft)] px-4 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--accent-gold)]">
            Transparansi Umat
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] dark:text-white sm:text-4xl">
            Laporan Keuangan Masjid
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--text-secondary)] dark:text-emerald-100/80">
            Catatan real-time pemasukan, pengeluaran, dan saldo kas masjid untuk keterbukaan
            informasi kepada jamaah.
          </p>
        </div>
      </section>

      {/* Ringkasan Saldo Terkini */}
      {latest && (
        <section className="relative z-10 mx-auto -mt-8 max-w-5xl px-4 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                <Wallet className="h-6 w-6" />
              </span>
              <div>
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  Saldo Kas Terkini
                </div>
                <div className="mt-0.5 text-xl font-bold text-[var(--text-primary)]">
                  {formatRupiah(latestBalance)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)]">
                <TrendingUp className="h-6 w-6" />
              </span>
              <div>
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  Pemasukan ({formatMonthLabel(latest.month)})
                </div>
                <div className="mt-0.5 text-xl font-bold text-[var(--status-success)]">
                  +{formatRupiah(latestIn)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-sm">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger)]">
                <TrendingDown className="h-6 w-6" />
              </span>
              <div>
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  Pengeluaran ({formatMonthLabel(latest.month)})
                </div>
                <div className="mt-0.5 text-xl font-bold text-[var(--status-danger)]">
                  -{formatRupiah(latestOut)}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6 sm:py-14">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <Calendar className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">Laporan per Bulan</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Pilih bulan untuk melihat rincian dana, kategori, dan daftar transaksi
            </p>
          </div>
        </div>

        {list.length > 0 ? (
          <div className={`grid gap-5 ${gridCols}`}>
            {list.map((item) => {
              const totalIn = item.snapshot?.total_in ?? 0;
              const totalOut = item.snapshot?.total_out ?? 0;
              const endBal = item.snapshot?.end_balance ?? 0;
              const sumFlow = totalIn + totalOut;
              const inPct = sumFlow > 0 ? Math.round((totalIn / sumFlow) * 100) : 50;

              return (
                <Link
                  key={item.month}
                  href={`/laporan-keuangan/${item.month}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/70 hover:shadow-md"
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1 bg-[var(--accent-gold)]"
                  />

                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-[var(--text-primary)]">
                        {formatMonthLabel(item.month)}
                      </h3>
                      <span className="rounded-full bg-[var(--status-success-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-success)]">
                        Real-Time
                      </span>
                    </div>

                    {/* Visual perbandingan masuk vs keluar */}
                    <div className="space-y-1.5">
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--status-danger)]/30">
                        <div
                          className="h-full bg-[var(--status-success)]"
                          style={{ width: `${inPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
                        <span>Pemasukan {inPct}%</span>
                        <span>Pengeluaran {100 - inPct}%</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 rounded-xl bg-[var(--bg-secondary)]/70 p-3.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--text-secondary)]">Total Pemasukan</span>
                        <span className="font-semibold text-[var(--status-success)]">
                          +{formatRupiah(totalIn)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--text-secondary)]">Total Pengeluaran</span>
                        <span className="font-semibold text-[var(--status-danger)]">
                          -{formatRupiah(totalOut)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-1.5 text-sm font-bold text-[var(--text-primary)]">
                        <span>Saldo Akhir</span>
                        <span className="text-[var(--accent-primary)]">
                          {formatRupiah(endBal)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                    <span>Lihat Rincian Lengkap</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-10 text-center text-sm text-[var(--text-muted)]">
            Belum ada catatan transaksi keuangan.
          </div>
        )}
      </div>
    </div>
  );
}
