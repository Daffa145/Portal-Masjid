"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { createBoardMembersBulkAction } from "@/app/admin/profile/actions";

interface RowInput {
  name: string;
  position: string;
  sortOrder: number;
}

export function BoardBulkForm() {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<RowInput[]>([{ name: "", position: "", sortOrder: 1 }]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const addRow = () => {
    setRows((prev) => [...prev, { name: "", position: "", sortOrder: prev.length + 1 }]);
  };

  const removeRow = (index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const updateRow = (index: number, patch: Partial<RowInput>) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  };

  const handleClose = () => {
    setOpen(false);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await createBoardMembersBulkAction(rows);
      if (res.error) {
        setError(res.error);
      } else {
        setRows([{ name: "", position: "", sortOrder: 1 }]);
        setOpen(false);
      }
    });
  };

  return (
    <>
      <div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah</span>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                Tambah Struktur Pengurus
              </h3>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg bg-[var(--status-danger-bg)] px-3 py-2 text-xs text-[var(--status-danger)]">
                  {error}
                </div>
              )}

              <div className="max-h-[55vh] space-y-2.5 overflow-y-auto pr-1">
                {rows.map((row, index) => (
                  <div key={index} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      required
                      value={row.name}
                      onChange={(e) => updateRow(index, { name: e.target.value })}
                      placeholder="Nama pengurus"
                      className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                    />
                    <input
                      required
                      value={row.position}
                      onChange={(e) => updateRow(index, { position: e.target.value })}
                      placeholder="Jabatan (mis. Ketua Takmir)"
                      className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                    />
                    <input
                      type="number"
                      min={1}
                      value={row.sortOrder}
                      onChange={(e) => {
                        const parsed = parseInt(e.target.value, 10);
                        updateRow(index, { sortOrder: Number.isNaN(parsed) ? 1 : parsed });
                      }}
                      title="Urutan"
                      className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                    />
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(index)}
                        aria-label="Hapus baris"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Baris</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                  >
                    {isPending ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
