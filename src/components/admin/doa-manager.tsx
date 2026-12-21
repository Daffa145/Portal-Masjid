"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

const PAGE_SIZE = 10;
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import {
  createDoaAction,
  deleteDoaAction,
  toggleDoaPublishedAction,
  updateDoaAction,
  type DoaActionResult,
} from "@/app/admin/doa/actions";

export interface DoaAdminItem {
  id: string;
  type: "doa" | "dzikir";
  category: string;
  title: string;
  arabic: string;
  latin: string;
  translation: string;
  source: string;
  repeat_count: number | null;
  sort_order: number;
  is_published: boolean;
}

export function DoaManager({ items }: { items: DoaAdminItem[] }) {
  const [showCreate, setShowCreate] = useState(false);
  const [editingItem, setEditingItem] = useState<DoaAdminItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<DoaAdminItem | null>(null);
  const [filterType, setFilterType] = useState<"all" | "doa" | "dzikir">("all");
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [feedback, setFeedback] = useState<DoaActionResult | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const [createType, setCreateType] = useState<"doa" | "dzikir">("doa");
  const [editType, setEditType] = useState<"doa" | "dzikir">("doa");

  const [createState, createFormAction, isCreating] = useActionState<
    DoaActionResult | null,
    FormData
  >(createDoaAction, null);

  const [editState, editFormAction, isUpdating] = useActionState<
    DoaActionResult | null,
    FormData
  >(updateDoaAction, null);

  useEffect(() => {
    if (createState?.success) {
      setShowCreate(false);
      setFeedback({ success: createState.success });
    }
  }, [createState]);

  useEffect(() => {
    if (editState?.success) {
      setEditingItem(null);
      setFeedback({ success: editState.success });
    }
  }, [editState]);

  const trimmed = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (filterType !== "all" && item.type !== filterType) return false;
    if (!trimmed) return true;
    return (
      item.title.toLowerCase().includes(trimmed) ||
      item.category.toLowerCase().includes(trimmed) ||
      item.translation.toLowerCase().includes(trimmed)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const doaCount = items.filter((i) => i.type === "doa").length;
  const dzikirCount = items.filter((i) => i.type === "dzikir").length;

  function confirmDelete() {
    if (!deletingItem) return;
    const fd = new FormData();
    fd.set("id", deletingItem.id);
    startDeleteTransition(async () => {
      const res = await deleteDoaAction(fd);
      setFeedback(res);
      setDeletingItem(null);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Kelola Doa &amp; Dzikir</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Tambah, ubah urutan, atau kelola bacaan doa harian dan dzikir untuk halaman publik.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setCreateType("doa");
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Doa / Dzikir</span>
        </button>
      </div>

      {feedback?.success && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-600 dark:text-emerald-300">
          <span>{feedback.success}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {feedback?.error && (
        <div className="flex items-center justify-between rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-600 dark:text-red-300">
          <span>{feedback.error}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Total Bacaan</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{items.length}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <BookOpen className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Doa Harian</p>
            <p className="mt-1 text-2xl font-bold text-[var(--accent-primary)]">{doaCount}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <BookOpen className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Bacaan Dzikir</p>
            <p className="mt-1 text-2xl font-bold text-[var(--accent-gold)]">{dzikirCount}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <Sparkles className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Tabel */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1 text-xs">
            {(
              [
                { key: "all", label: "Semua" },
                { key: "doa", label: "Doa" },
                { key: "dzikir", label: "Dzikir" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setFilterType(t.key);
                  setCurrentPage(1);
                }}
                className={`rounded-lg px-3 py-1 font-semibold transition ${
                  filterType === t.key
                    ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex w-full max-w-xs items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-1.5">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari judul atau kategori..."
              className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCurrentPage(1);
                }}
              >
                <X className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Urutan</th>
                <th className="px-4 py-3">Judul &amp; Sumber</th>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-center">Tampil</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {paged.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--bg-secondary)]/40">
                  <td className="px-4 py-3.5 font-mono text-xs text-[var(--text-muted)]">
                    #{item.sort_order}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-[var(--text-primary)]">{item.title}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {item.source || "—"}
                      {item.type === "dzikir" && item.repeat_count
                        ? ` · ${item.repeat_count}×`
                        : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.type === "doa"
                          ? "bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"
                          : "bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]"
                      }`}
                    >
                      {item.type === "doa" ? "Doa" : "Dzikir"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                    {item.category}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <form action={toggleDoaPublishedAction} className="inline-flex">
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="isPublished" value={String(item.is_published)} />
                      <ToggleSwitch
                        enabled={item.is_published}
                        label={`Ubah status tampil ${item.title}`}
                      />
                    </form>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setEditType(item.type);
                          setEditingItem(item);
                        }}
                        title={`Edit ${item.title}`}
                        className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setDeletingItem(item);
                        }}
                        title={`Hapus ${item.title}`}
                        className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-xs text-[var(--text-muted)]">
                    Belum ada data doa atau dzikir.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-4 text-xs">
            <span className="text-[var(--text-muted)]">
              Menampilkan {(safePage - 1) * PAGE_SIZE + 1}&ndash;
              {Math.min(safePage * PAGE_SIZE, filtered.length)} dari {filtered.length} bacaan
            </span>
            <nav aria-label="Pagination doa dan dzikir admin" className="flex items-center gap-1">
              {safePage > 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentPage(safePage - 1)}
                  aria-label="Halaman sebelumnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              ) : (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50">
                  <ChevronLeft className="h-4 w-4" />
                </span>
              )}

              <span
                aria-current="page"
                className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-2.5 font-medium text-[var(--accent-primary-foreground)]"
              >
                {safePage}
              </span>

              {safePage < totalPages ? (
                <button
                  type="button"
                  onClick={() => setCurrentPage(safePage + 1)}
                  aria-label="Halaman berikutnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50">
                  <ChevronRight className="h-4 w-4" />
                </span>
              )}
            </nav>
          </div>
        )}
      </section>

      {/* Modal Tambah */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShowCreate(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Tambah Doa / Dzikir
              </h2>
              <button type="button" onClick={() => setShowCreate(false)}>
                <X className="h-4 w-4 text-[var(--text-muted)]" />
              </button>
            </div>

            <form action={createFormAction} className="mt-4 space-y-4">
              {createState?.error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-600 dark:text-red-300">
                  {createState.error}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Jenis
                  </label>
                  <select
                    name="type"
                    value={createType}
                    onChange={(e) => setCreateType(e.target.value as "doa" | "dzikir")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  >
                    <option value="doa">Doa Harian</option>
                    <option value="dzikir">Dzikir</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Kategori
                  </label>
                  <input
                    type="text"
                    name="category"
                    required
                    placeholder="Mis. Ibadah & Masjid"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Judul Doa / Dzikir
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  placeholder="Contoh: Doa Masuk Masjid"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Teks Arab
                </label>
                <textarea
                  name="arabic"
                  required
                  rows={3}
                  dir="rtl"
                  placeholder="Masukkan teks Arab..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-right font-serif text-lg text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Transliterasi Latin
                </label>
                <textarea
                  name="latin"
                  rows={2}
                  placeholder="Bacaan latin..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Arti / Terjemahan
                </label>
                <textarea
                  name="translation"
                  required
                  rows={3}
                  placeholder="Arti dalam bahasa Indonesia..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Sumber / Riwayat
                  </label>
                  <input
                    type="text"
                    name="source"
                    placeholder="HR. Muslim / QS. Al-Baqarah: 201"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Urutan
                  </label>
                  <input
                    type="number"
                    name="sortOrder"
                    defaultValue={items.length + 1}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              {createType === "dzikir" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Target Hitungan Dzikir (mis. 3, 33, 100)
                  </label>
                  <input
                    type="number"
                    name="repeatCount"
                    min={1}
                    placeholder="33"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isCreating ? "Menyimpan..." : "Simpan"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-bold text-[var(--text-primary)]">Edit Doa / Dzikir</h2>
              <button type="button" onClick={() => setEditingItem(null)}>
                <X className="h-4 w-4 text-[var(--text-muted)]" />
              </button>
            </div>

            <form key={editingItem.id} action={editFormAction} className="mt-4 space-y-4">
              <input type="hidden" name="id" value={editingItem.id} />

              {editState?.error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-600 dark:text-red-300">
                  {editState.error}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Jenis
                  </label>
                  <select
                    name="type"
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as "doa" | "dzikir")}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  >
                    <option value="doa">Doa Harian</option>
                    <option value="dzikir">Dzikir</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Kategori
                  </label>
                  <input
                    type="text"
                    name="category"
                    required
                    defaultValue={editingItem.category}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Judul Doa / Dzikir
                </label>
                <input
                  type="text"
                  name="title"
                  required
                  defaultValue={editingItem.title}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Teks Arab
                </label>
                <textarea
                  name="arabic"
                  required
                  rows={3}
                  dir="rtl"
                  defaultValue={editingItem.arabic}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-right font-serif text-lg text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Transliterasi Latin
                </label>
                <textarea
                  name="latin"
                  rows={2}
                  defaultValue={editingItem.latin}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Arti / Terjemahan
                </label>
                <textarea
                  name="translation"
                  required
                  rows={3}
                  defaultValue={editingItem.translation}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Sumber / Riwayat
                  </label>
                  <input
                    type="text"
                    name="source"
                    defaultValue={editingItem.source}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Urutan
                  </label>
                  <input
                    type="number"
                    name="sortOrder"
                    defaultValue={editingItem.sort_order}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              {editType === "dzikir" && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Target Hitungan Dzikir
                  </label>
                  <input
                    type="number"
                    name="repeatCount"
                    min={1}
                    defaultValue={editingItem.repeat_count ?? ""}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isUpdating ? "Menyimpan..." : "Simpan Perubahan"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deletingItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setDeletingItem(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-bold text-[var(--text-primary)]">Hapus Bacaan?</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              Bacaan <strong className="text-[var(--text-primary)]">{deletingItem.title}</strong>{" "}
              akan dihapus permanen.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                disabled={isDeleting}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isDeleting ? "Menghapus..." : "Hapus"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
