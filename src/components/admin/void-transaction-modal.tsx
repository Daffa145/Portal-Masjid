"use client";

import { useActionState, useState } from "react";
import { Ban, X } from "lucide-react";
import { voidFinanceTransactionAction } from "@/app/admin/keuangan/transaksi/actions";

export function VoidTransactionModal({ txId, txNumber }: { txId: string; txNumber: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(voidFinanceTransactionAction, null);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--status-danger)]/40 bg-[var(--status-danger-bg)] px-4 py-2 text-xs font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger)]/15"
      >
        <Ban className="h-3.5 w-3.5" />
        <span>Batalkan (Void)</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Batalkan Transaksi {txNumber}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={formAction} className="space-y-4">
              <input type="hidden" name="id" value={txId} />
              {state?.error && (
                <div className="rounded-lg bg-[var(--status-danger-bg)] px-3 py-2 text-xs text-[var(--status-danger)]">
                  {state.error}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Alasan Pembatalan (wajib diisi)
                </label>
                <textarea
                  name="reason"
                  rows={3}
                  required
                  placeholder="Jelaskan alasan pembatalan transaksi ini..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-[var(--status-danger)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {isPending ? "Memproses..." : "Konfirmasi Void"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
