"use client";

import { useActionState, useMemo, useState } from "react";
import { createFinanceTransactionAction } from "@/app/admin/keuangan/transaksi/actions";
import { CalendarInput } from "@/components/admin/calendar-input";
import { formatRupiah } from "@/lib/finance/validation";

interface OptionItem {
  id: string;
  name: string;
}

interface CategoryItem extends OptionItem {
  kind: "masuk" | "keluar";
  is_system: boolean;
}

interface TransactionFormProps {
  accounts: OptionItem[];
  funds: OptionItem[];
  categories: CategoryItem[];
  fundBalances: Record<string, number>;
}

const INPUT_CLASS =
  "w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]";

export function TransactionForm({
  accounts,
  funds,
  categories,
  fundBalances,
}: TransactionFormProps) {
  const [state, formAction, isPending] = useActionState(createFinanceTransactionAction, null);
  const [kind, setKind] = useState<
    "pemasukan" | "pengeluaran" | "transfer_dana" | "transfer_akun" | "saldo_awal"
  >("pemasukan");
  const [selectedFundId, setSelectedFundId] = useState(funds[0]?.id ?? "");
  const [amountRaw, setAmountRaw] = useState("");
  const [hasFiles, setHasFiles] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : String(Date.now())
  );

  const filteredCategories = useMemo(() => {
    if (kind === "pemasukan") {
      return categories.filter((c) => c.kind === "masuk" && !c.is_system);
    }
    if (kind === "pengeluaran") {
      return categories.filter((c) => c.kind === "keluar");
    }
    if (kind === "saldo_awal") {
      return categories.filter((c) => c.is_system);
    }
    return [];
  }, [categories, kind]);

  const formattedAmount = amountRaw
    ? new Intl.NumberFormat("id-ID").format(Number(amountRaw))
    : "";

  const currentFundBalance = fundBalances[selectedFundId] ?? 0;

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
    >
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

      {state?.error && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger)]"
        >
          {state.error}
        </div>
      )}

      {/* Pilihan Jenis Transaksi */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
          Jenis Transaksi
        </label>
        <select
          name="kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
          className={INPUT_CLASS}
        >
          <option value="pemasukan">Pemasukan (Kas Masuk)</option>
          <option value="pengeluaran">Pengeluaran (Kas Keluar)</option>
          <option value="transfer_dana">Transfer Antar Dana</option>
          <option value="transfer_akun">Transfer Antar Akun Kas</option>
          <option value="saldo_awal">Saldo Awal</option>
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
            Tanggal Kejadian
          </label>
          <CalendarInput
            name="txDate"
            required
            defaultValue={new Date().toISOString().slice(0, 10)}
            placeholder="Pilih tanggal transaksi"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
            Jumlah (Rupiah)
          </label>
          <input
            name="amount"
            type="text"
            inputMode="numeric"
            required
            value={formattedAmount}
            onChange={(e) => setAmountRaw(e.target.value.replace(/\D/g, ""))}
            placeholder="0"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {/* Akun & Dana sesuai jenis */}
      {kind === "transfer_dana" ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Akun Kas
            </label>
            <select name="accountId" required className={INPUT_CLASS}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Dari Dana
            </label>
            <select
              name="fromFundId"
              required
              value={selectedFundId}
              onChange={(e) => setSelectedFundId(e.target.value)}
              className={INPUT_CLASS}
            >
              {funds.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Ke Dana
            </label>
            <select name="toFundId" required className={INPUT_CLASS}>
              {funds.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : kind === "transfer_akun" ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Dari Akun
            </label>
            <select name="fromAccountId" required className={INPUT_CLASS}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Ke Akun
            </label>
            <select name="toAccountId" required className={INPUT_CLASS}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Dana
            </label>
            <select
              name="fundId"
              required
              value={selectedFundId}
              onChange={(e) => setSelectedFundId(e.target.value)}
              className={INPUT_CLASS}
            >
              {funds.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Akun Kas
            </label>
            <select name="accountId" required className={INPUT_CLASS}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Dana
            </label>
            <select
              name="fundId"
              required
              value={selectedFundId}
              onChange={(e) => setSelectedFundId(e.target.value)}
              className={INPUT_CLASS}
            >
              {funds.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Saldo dana: <strong className="text-[var(--text-primary)]">{formatRupiah(currentFundBalance)}</strong>
            </p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Kategori
            </label>
            <select name="categoryId" required className={INPUT_CLASS}>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {kind === "pemasukan" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Nama Donatur (opsional)
            </label>
            <input name="donorName" placeholder="Kosong = Hamba Allah" className={INPUT_CLASS} />
          </div>
          <div className="flex items-end pb-2.5">
            <label className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <input type="checkbox" name="donorPublic" className="h-4 w-4 accent-[var(--accent-primary)]" />
              <span>Tampilkan nama donatur di laporan publik</span>
            </label>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
            {kind === "transfer_dana" ? "Alasan Transfer (wajib)" : "Keterangan Internal"}
          </label>
          <input
            name="internalNote"
            required={kind === "transfer_dana"}
            placeholder={
              kind === "transfer_dana"
                ? "Alasan pemindahan dana..."
                : "Catatan khusus pengurus (tidak tampil di publik)"
            }
            className={INPUT_CLASS}
          />
        </div>

        {kind !== "transfer_dana" && kind !== "transfer_akun" && (
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Keterangan Publik (opsional)
            </label>
            <input
              name="publicNote"
              placeholder="Ringkasan yang tampil di laporan publik"
              className={INPUT_CLASS}
            />
          </div>
        )}
      </div>

      {kind !== "transfer_dana" && kind !== "transfer_akun" && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
            Bukti Transaksi (JPG, PNG, WebP, PDF — maks. 5 MB, maks. 3 file)
          </label>
          <input
            name="attachments"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(e) => setHasFiles((e.target.files?.length ?? 0) > 0)}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          {kind === "pengeluaran" && !hasFiles && (
            <p className="mt-1.5 text-xs text-[var(--accent-gold)]">
              Peringatan: Sangat disarankan melampirkan foto nota/kwitansi untuk pengeluaran.
            </p>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
        >
          {isPending ? "Menyimpan..." : "Simpan Transaksi"}
        </button>
      </div>
    </form>
  );
}
