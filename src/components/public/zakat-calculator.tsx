"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Calculator, CheckCircle2, Coins, RotateCcw, Sparkles, Users } from "lucide-react";

type ZakatTab = "penghasilan" | "mal" | "fitrah";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(amount)));
}

function parseNumericInput(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

function formatInputNumber(val: number): string {
  if (!val) return "";
  return new Intl.NumberFormat("id-ID").format(val);
}

export function ZakatCalculator() {
  const [activeTab, setActiveTab] = useState<ZakatTab>("penghasilan");

  // Harga emas default untuk acuan nisab (dapat diubah user, reset saat refresh)
  const [goldPricePerGram, setGoldPricePerGram] = useState<number>(1_500_000);

  // Zakat Penghasilan
  const [monthlyIncome, setMonthlyIncome] = useState<number>(0);
  const [monthlyBonus, setMonthlyBonus] = useState<number>(0);
  const [monthlyExpense, setMonthlyExpense] = useState<number>(0);

  // Zakat Mal
  const [malSavings, setMalSavings] = useState<number>(0);
  const [malAssets, setMalAssets] = useState<number>(0);
  const [malDebt, setMalDebt] = useState<number>(0);

  // Zakat Fitrah
  const [fitrahPeople, setFitrahPeople] = useState<number>(1);
  const [ricePricePerKg, setRicePricePerKg] = useState<number>(15_000);

  const calculation = useMemo(() => {
    const safeGold = Math.max(0, goldPricePerGram);
    const nisabYearly = safeGold * 85;
    const nisabMonthly = Math.round(nisabYearly / 12);

    if (activeTab === "penghasilan") {
      const net = Math.max(0, monthlyIncome + monthlyBonus - monthlyExpense);
      const wajib = safeGold > 0 && net >= nisabMonthly;
      const zakat = wajib ? Math.round(net * 0.025) : 0;
      return {
        net,
        nisab: nisabMonthly,
        wajib,
        zakat,
        riceKg: 0,
        subtitle: "Acuan nisab: 85 gram emas per tahun (dibagi 12 bulan)",
      };
    }

    if (activeTab === "mal") {
      const net = Math.max(0, malSavings + malAssets - malDebt);
      const wajib = safeGold > 0 && net >= nisabYearly;
      const zakat = wajib ? Math.round(net * 0.025) : 0;
      return {
        net,
        nisab: nisabYearly,
        wajib,
        zakat,
        riceKg: 0,
        subtitle: "Acuan nisab: 85 gram emas (haul 1 tahun)",
      };
    }

    const people = Math.max(1, fitrahPeople);
    const riceKg = people * 2.5;
    const zakat = Math.round(riceKg * Math.max(0, ricePricePerKg));
    return {
      net: zakat,
      nisab: 0,
      wajib: zakat > 0,
      zakat,
      riceKg,
      subtitle: "Ketentuan: 2,5 kg beras per jiwa",
    };
  }, [
    activeTab,
    goldPricePerGram,
    monthlyIncome,
    monthlyBonus,
    monthlyExpense,
    malSavings,
    malAssets,
    malDebt,
    fitrahPeople,
    ricePricePerKg,
  ]);

  function handleReset() {
    setGoldPricePerGram(1_500_000);
    setMonthlyIncome(0);
    setMonthlyBonus(0);
    setMonthlyExpense(0);
    setMalSavings(0);
    setMalAssets(0);
    setMalDebt(0);
    setFitrahPeople(1);
    setRicePricePerKg(15_000);
  }

  return (
    <section id="kalkulator-zakat" className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Kalkulator Zakat
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Hitung kewajiban zakat penghasilan, mal, dan fitrah secara cepat dan mudah
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--accent-gold)]">
          <Sparkles className="h-3.5 w-3.5" />
          Hitung Otomatis
        </span>
      </div>

      {/* Card Kalkulator */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm">
        <div className="grid lg:grid-cols-12">
          {/* Kolom Kiri: Input */}
          <div className="space-y-5 p-6 sm:p-8 lg:col-span-7">
            {/* Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1 text-xs">
                {(
                  [
                    { key: "penghasilan", label: "Penghasilan" },
                    { key: "mal", label: "Zakat Mal" },
                    { key: "fitrah", label: "Zakat Fitrah" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`rounded-lg px-3.5 py-2 font-semibold transition ${
                      activeTab === tab.key
                        ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Form per Tab */}
            {activeTab === "penghasilan" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Penghasilan / Gaji per Bulan (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(monthlyIncome)}
                    onChange={(e) => setMonthlyIncome(parseNumericInput(e.target.value))}
                    placeholder="Contoh: 10.000.000"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Bonus / Penghasilan Lain (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(monthlyBonus)}
                    onChange={(e) => setMonthlyBonus(parseNumericInput(e.target.value))}
                    placeholder="0"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Pengeluaran Pokok / Utang (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(monthlyExpense)}
                    onChange={(e) => setMonthlyExpense(parseNumericInput(e.target.value))}
                    placeholder="0"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Harga Emas per Gram Saat Ini (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(goldPricePerGram)}
                    onChange={(e) => setGoldPricePerGram(parseNumericInput(e.target.value))}
                    placeholder="1.500.000"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {activeTab === "mal" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Tabungan, Deposito &amp; Uang Tunai (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(malSavings)}
                    onChange={(e) => setMalSavings(parseNumericInput(e.target.value))}
                    placeholder="Contoh: 150.000.000"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Emas, Saham &amp; Aset Lain (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(malAssets)}
                    onChange={(e) => setMalAssets(parseNumericInput(e.target.value))}
                    placeholder="0"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Utang Jatuh Tempo (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(malDebt)}
                    onChange={(e) => setMalDebt(parseNumericInput(e.target.value))}
                    placeholder="0"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Harga Emas per Gram Saat Ini (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(goldPricePerGram)}
                    onChange={(e) => setGoldPricePerGram(parseNumericInput(e.target.value))}
                    placeholder="1.500.000"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {activeTab === "fitrah" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Jumlah Jiwa
                  </label>
                  <div className="relative">
                    <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={fitrahPeople}
                      onChange={(e) =>
                        setFitrahPeople(Math.max(1, Math.min(100, Number(e.target.value) || 1)))
                      }
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                    Harga Beras per Kg (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(ricePricePerKg)}
                    onChange={(e) => setRicePricePerKg(parseNumericInput(e.target.value))}
                    placeholder="15.000"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Kolom Kanan: Hasil Perhitungan */}
          <div className="flex flex-col justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
                  <Coins className="h-4 w-4" />
                  Hasil Perhitungan
                </span>

                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                    calculation.wajib
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                      : "bg-[var(--bg-card)] text-[var(--text-muted)]"
                  }`}
                >
                  {calculation.wajib && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {activeTab === "fitrah"
                    ? "Siap Tunaikan"
                    : calculation.wajib
                      ? "Wajib Zakat"
                      : "Belum Mencapai Nisab"}
                </span>
              </div>

              <div className="rounded-2xl border border-[var(--accent-gold)]/30 bg-[var(--bg-card)] p-5 shadow-xs">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {activeTab === "fitrah"
                    ? "Total Zakat Fitrah"
                    : "Total Zakat yang Harus Ditunaikan (2,5%)"}
                </p>
                <p className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--accent-primary)]">
                  {formatRupiah(calculation.zakat)}
                </p>
                {activeTab === "fitrah" && (
                  <p className="mt-1 text-xs font-medium text-[var(--accent-gold)]">
                    Atau setara {calculation.riceKg.toLocaleString("id-ID")} kg beras ({fitrahPeople}{" "}
                    jiwa)
                  </p>
                )}
              </div>

              <div className="space-y-2.5 text-xs">
                {activeTab !== "fitrah" && (
                  <>
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <span className="text-[var(--text-muted)]">Harta / Penghasilan Bersih</span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {formatRupiah(calculation.net)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <span className="text-[var(--text-muted)]">Batas Nisab</span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {formatRupiah(calculation.nisab)}
                      </span>
                    </div>
                  </>
                )}
                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {calculation.subtitle}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-2">
              <a
                href="#sedekah"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-3 text-xs font-semibold text-[var(--accent-primary-foreground)] shadow-xs transition hover:bg-[var(--accent-primary-hover)]"
              >
                <span>Salurkan via Rekening / QRIS Masjid</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
