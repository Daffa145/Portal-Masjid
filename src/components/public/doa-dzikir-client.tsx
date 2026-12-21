"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  HandHeart,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

type MainTab = "doa" | "dzikir";
const PAGE_SIZE = 10;

export interface DoaDzikirItem {
  id: string;
  type: MainTab;
  category: string;
  title: string;
  arabic: string;
  latin: string;
  translation: string;
  source: string;
  repeat_count?: number | null;
}

export function DoaDzikirClient({
  items,
  initialItemId,
}: {
  items: DoaDzikirItem[];
  initialItemId?: string;
}) {
  const initialTarget = initialItemId ? items.find((i) => i.id === initialItemId) : undefined;

  const [filterType, setFilterType] = useState<"all" | MainTab>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selected, setSelected] = useState<DoaDzikirItem | null>(initialTarget ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [tasbihCounts, setTasbihCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (initialTarget) {
      setSelected(initialTarget);
    }
  }, [initialTarget]);

  const typeItems = useMemo(
    () => (filterType === "all" ? items : items.filter((item) => item.type === filterType)),
    [items, filterType]
  );

  const categories = useMemo(() => {
    const set = new Set<string>(["Semua"]);
    for (const item of typeItems) {
      set.add(item.category);
    }
    return Array.from(set);
  }, [typeItems]);

  const trimmed = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return typeItems.filter((item) => {
      if (selectedCategory !== "Semua" && item.category !== selectedCategory) {
        return false;
      }
      if (!trimmed) return true;
      return (
        item.title.toLowerCase().includes(trimmed) ||
        item.source.toLowerCase().includes(trimmed) ||
        item.category.toLowerCase().includes(trimmed)
      );
    });
  }, [typeItems, selectedCategory, trimmed]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleTypeChange(next: "all" | MainTab) {
    setFilterType(next);
    setSelectedCategory("Semua");
    setCurrentPage(1);
  }

  function handleCategoryChange(cat: string) {
    setSelectedCategory(cat);
    setCurrentPage(1);
  }

  function handleSearchChange(val: string) {
    setQuery(val);
    setCurrentPage(1);
  }

  async function handleCopy(item: DoaDzikirItem) {
    const text = `${item.title}\n\n${item.arabic}\n\n${item.latin}\n\nArtinya: "${item.translation}" (${item.source})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    } catch {
      // Abaikan jika browser memblokir clipboard
    }
  }

  function incrementTasbih(id: string, target: number) {
    setTasbihCounts((prev) => {
      const current = prev[id] ?? 0;
      const next = current >= target ? target : current + 1;
      return { ...prev, [id]: next };
    });
  }

  function resetTasbih(id: string) {
    setTasbihCounts((prev) => ({ ...prev, [id]: 0 }));
  }

  return (
    <div className="pb-16">
      {/* Banner Header (Adaptif Light & Dark) */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-12 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14] dark:opacity-[0.07]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23b47b2b' stroke-width='1'%3E%3Cpath d='M30 0l8.7 21.3L60 30l-21.3 8.7L30 60l-8.7-21.3L0 30l21.3-8.7z'/%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
            <HandHeart className="h-3.5 w-3.5" />
            Amalan Harian
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Doa &amp; Dzikir Harian
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
            Pilih doa atau dzikir dari daftar di bawah, lalu klik <strong>Lihat</strong> untuk
            membaca teks Arab, latin, arti, serta penghitung dzikir.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-6xl space-y-6 px-4 sm:px-6">
        {/* Card Tabel Utama */}
        <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs">
          {/* Toolbar Filter Semua / Doa / Dzikir & Pencarian */}
          <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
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
                    onClick={() => handleTypeChange(t.key)}
                    className={`rounded-lg px-3.5 py-1.5 font-semibold transition ${
                      filterType === t.key
                        ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]">
                {filteredItems.length} Bacaan
              </span>
            </div>

            <div className="flex w-full max-w-xs items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-1.5">
              <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Cari judul atau sumber..."
                aria-label="Cari doa atau dzikir"
                className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Hapus pencarian"
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Kategori */}
          {categories.length > 2 && (
            <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/30 px-5 py-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    selectedCategory === cat
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Tabel Urutan */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="w-20 px-5 py-3">Urutan</th>
                  <th className="px-4 py-3">Judul &amp; Sumber</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {pagedItems.map((item, idx) => (
                  <tr key={item.id} className="transition-colors hover:bg-[var(--bg-secondary)]/40">
                    <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-muted)]">
                      #{(safePage - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[var(--text-primary)]">{item.title}</div>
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
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(item)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary)] transition hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-foreground)]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Lihat</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {pagedItems.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-xs text-[var(--text-muted)]">
                      Belum ada bacaan yang sesuai atau diterbitkan.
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
                {Math.min(safePage * PAGE_SIZE, filteredItems.length)} dari {filteredItems.length}{" "}
                bacaan
              </span>
              <nav aria-label="Pagination doa dan dzikir" className="flex items-center gap-1">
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
      </div>

      {/* Modal Detail Doa / Dzikir */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doa-page-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Tutup modal doa"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    selected.type === "doa"
                      ? "bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"
                      : "bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]"
                  }`}
                >
                  <BookOpen className="h-3 w-3" />
                  {selected.type === "doa" ? "Doa Harian" : "Dzikir"}
                </span>
                <span className="rounded-full bg-[var(--bg-secondary)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  {selected.category}
                </span>
                {selected.type === "dzikir" && selected.repeat_count && (
                  <span className="rounded-full bg-[var(--accent-primary)]/10 px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
                    Dibaca {selected.repeat_count}&times;
                  </span>
                )}
              </div>

              <h2
                id="doa-page-modal-title"
                className="text-xl font-bold leading-snug text-[var(--text-primary)]"
              >
                {selected.title}
              </h2>

              <p
                dir="rtl"
                lang="ar"
                className="rounded-2xl bg-[var(--bg-secondary)]/70 px-5 py-4 text-right font-serif text-2xl leading-[2.2] text-[var(--text-primary)] sm:text-[26px]"
              >
                {selected.arabic}
              </p>

              {selected.latin && (
                <p className="text-sm italic leading-relaxed text-[var(--accent-gold)]">
                  {selected.latin}
                </p>
              )}

              <p className="text-justify text-sm font-medium leading-relaxed text-[var(--text-primary)]/95">
                &ldquo;{selected.translation}&rdquo;
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Sumber: {selected.source || "—"}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(selected)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  >
                    {copiedId === selected.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>

                  {selected.type === "dzikir" && (selected.repeat_count ?? 0) > 0 && (
                    <div className="flex items-center gap-1.5">
                      {(tasbihCounts[selected.id] ?? 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => resetTasbih(selected.id)}
                          title="Ulangi hitungan"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => incrementTasbih(selected.id, selected.repeat_count ?? 1)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                          (tasbihCounts[selected.id] ?? 0) >= (selected.repeat_count ?? 1)
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                            : "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)]"
                        }`}
                      >
                        {(tasbihCounts[selected.id] ?? 0) >= (selected.repeat_count ?? 1) && (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        <span>
                          Hitung: {tasbihCounts[selected.id] ?? 0} / {selected.repeat_count}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
