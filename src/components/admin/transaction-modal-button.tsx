"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { TransactionForm } from "@/components/admin/transaction-form";

interface OptionItem {
  id: string;
  name: string;
}

interface CategoryItem extends OptionItem {
  kind: "masuk" | "keluar";
  is_system: boolean;
}

interface TransactionModalButtonProps {
  accounts: OptionItem[];
  funds: OptionItem[];
  categories: CategoryItem[];
  fundBalances: Record<string, number>;
}

export function TransactionModalButton({
  accounts,
  funds,
  categories,
  fundBalances,
}: TransactionModalButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)]"
      >
        <Plus className="h-4 w-4" />
        <span>Tambah Transaksi</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                Tambah Transaksi Baru
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <TransactionForm
              accounts={accounts}
              funds={funds}
              categories={categories}
              fundBalances={fundBalances}
            />
          </div>
        </div>
      )}
    </>
  );
}
