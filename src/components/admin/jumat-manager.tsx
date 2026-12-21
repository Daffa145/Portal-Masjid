"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import {
  CalendarCheck2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Mic2,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import {
  createJumatScheduleAction,
  deleteJumatScheduleAction,
  toggleJumatPublishedAction,
  updateJumatScheduleAction,
  type JumatActionResult,
} from "@/app/admin/jadwal-jumat/actions";

export interface JumatAdminItem {
  id: string;
  schedule_date: string;
  khatib: string;
  imam: string;
  muadzin: string;
  sermon_title: string;
  notes: string;
  is_published: boolean;
}

const PAGE_SIZE = 10;

function formatIndoDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1)).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function JumatManager({ items }: { items: JumatAdminItem[] }) {
  const [showCreate, setShowCreate] = useState(false);
  const [editingItem, setEditingItem] = useState<JumatAdminItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<JumatAdminItem | null>(null);
  const [filterTime, setFilterTime] = useState<"all" | "upcoming" | "past">("all");
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [feedback, setFeedback] = useState<JumatActionResult | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const [createState, createFormAction, isCreating] = useActionState<
    JumatActionResult | null,
    FormData
  >(createJumatScheduleAction, null);

  const [editState, editFormAction, isUpdating] = useActionState<
    JumatActionResult | null,
    FormData
  >(updateJumatScheduleAction, null);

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

  const todayIso = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const trimmed = query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    const isUpcoming = item.schedule_date >= todayIso;
    if (filterTime === "upcoming" && !isUpcoming) return false;
    if (filterTime === "past" && isUpcoming) return false;
    if (!trimmed) return true;
    return (
      item.khatib.toLowerCase().includes(trimmed) ||
      item.imam.toLowerCase().includes(trimmed) ||
      item.muadzin.toLowerCase().includes(trimmed) ||
      item.sermon_title.toLowerCase().includes(trimmed)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const upcomingCount = items.filter((i) => i.schedule_date >= todayIso).length;
  const publishedCount = items.filter((i) => i.is_published).length;

  function confirmDelete() {
    if (!deletingItem) return;
    const fd = new FormData();
    fd.set("id", deletingItem.id);
    startDeleteTransition(async () => {
      const res = await deleteJumatScheduleAction(fd);
      setFeedback(res);
      setDeletingItem(null);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Jadwal Imam, Khatib &amp; Muadzin
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Kelola daftar petugas Sholat Jumat beserta tema khutbah yang tampil di portal jamaah.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Jadwal</span>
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
            <p className="text-xs font-medium text-[var(--text-muted)]">Total Jadwal</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{items.length}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <CalendarDays className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Akan Datang</p>
            <p className="mt-1 text-2xl font-bold text-[var(--accent-gold)]">{upcomingCount}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <CalendarCheck2 className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Dipublikasikan</p>
            <p className="mt-1 text-2xl font-bold text-[var(--accent-primary)]">
              {publishedCount}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <UserCheck className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Tabel Jadwal */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1 text-xs">
            {(
              [
                { key: "all", label: "Semua" },
                { key: "upcoming", label: "Akan Datang" },
                { key: "past", label: "Selesai" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setFilterTime(t.key);
                  setCurrentPage(1);
                }}
                className={`rounded-lg px-3 py-1 font-semibold transition ${
                  filterTime === t.key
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
              placeholder="Cari khatib, imam, atau tema..."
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
                <th className="px-5 py-3">Tanggal &amp; Tema Khutbah</th>
                <th className="px-4 py-3">Khatib</th>
                <th className="px-4 py-3">Imam</th>
                <th className="px-4 py-3">Muadzin</th>
                <th className="px-4 py-3 text-center">Tampil</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {paged.map((item) => {
                const isUpcoming = item.schedule_date >= todayIso;
                return (
                  <tr key={item.id} className="hover:bg-[var(--bg-secondary)]/40">
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {formatIndoDate(item.schedule_date)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isUpcoming
                              ? "bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"
                              : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                          }`}
                        >
                          {isUpcoming ? "Akan Datang" : "Selesai"}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {item.sermon_title || "Tema khutbah belum diisi"}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[var(--text-primary)]">
                      {item.khatib}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                      {item.imam}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                      {item.muadzin || "—"}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <form action={toggleJumatPublishedAction} className="inline-flex">
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="isPublished" value={String(item.is_published)} />
                        <ToggleSwitch
                          enabled={item.is_published}
                          label={`Ubah status tampil jadwal ${item.schedule_date}`}
                        />
                      </form>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFeedback(null);
                            setEditingItem(item);
                          }}
                          title="Edit jadwal"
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
                          title="Hapus jadwal"
                          className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {paged.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-xs text-[var(--text-muted)]">
                    Belum ada jadwal imam, khatib &amp; muadzin.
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
              {Math.min(safePage * PAGE_SIZE, filtered.length)} dari {filtered.length} jadwal
            </span>
            <nav aria-label="Pagination jadwal jumat admin" className="flex items-center gap-1">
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

      {/* Modal Tambah Jadwal */}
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
              <div className="flex items-center gap-2">
                <Mic2 className="h-4 w-4 text-[var(--accent-gold)]" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Tambah Jadwal Petugas Jumat
                </h2>
              </div>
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

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Tanggal Pelaksanaan (Jumat)
                </label>
                <input
                  type="date"
                  name="scheduleDate"
                  required
                  defaultValue={todayIso}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Nama Khatib
                  </label>
                  <input
                    type="text"
                    name="khatib"
                    required
                    placeholder="Ustadz / KH. ..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Nama Imam
                  </label>
                  <input
                    type="text"
                    name="imam"
                    required
                    placeholder="Ustadz ..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Nama Muadzin (Opsional)
                </label>
                <input
                  type="text"
                  name="muadzin"
                  placeholder="Contoh: Bilal Ahmad"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Tema / Judul Khutbah
                </label>
                <input
                  type="text"
                  name="sermonTitle"
                  placeholder="Contoh: Menjaga Ukhuwah Islamiyah di Era Digital"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Mis. Waktu adzan Jumat pukul 11.55 WIB"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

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
                  <span>{isCreating ? "Menyimpan..." : "Simpan Jadwal"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Jadwal */}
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
              <div className="flex items-center gap-2">
                <Mic2 className="h-4 w-4 text-[var(--accent-gold)]" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Edit Jadwal Petugas Jumat
                </h2>
              </div>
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

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Tanggal Pelaksanaan (Jumat)
                </label>
                <input
                  type="date"
                  name="scheduleDate"
                  required
                  defaultValue={editingItem.schedule_date}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Nama Khatib
                  </label>
                  <input
                    type="text"
                    name="khatib"
                    required
                    defaultValue={editingItem.khatib}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Nama Imam
                  </label>
                  <input
                    type="text"
                    name="imam"
                    required
                    defaultValue={editingItem.imam}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Nama Muadzin (Opsional)
                </label>
                <input
                  type="text"
                  name="muadzin"
                  defaultValue={editingItem.muadzin}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Tema / Judul Khutbah
                </label>
                <input
                  type="text"
                  name="sermonTitle"
                  defaultValue={editingItem.sermon_title}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={editingItem.notes}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>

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
            <h2 className="text-base font-bold text-[var(--text-primary)]">Hapus Jadwal?</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              Jadwal Jumat tanggal{" "}
              <strong className="text-[var(--text-primary)]">
                {formatIndoDate(deletingItem.schedule_date)}
              </strong>{" "}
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
