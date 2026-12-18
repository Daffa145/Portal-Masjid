"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BookOpen, Check, Copy, Eye, Search, X } from "lucide-react";
import type { DoaDzikirItem } from "@/components/public/doa-dzikir-client";

export function DoaLandingTable({ items }: { items: DoaDzikirItem[] }) {
  const [filterType, setFilterType] = useState<"all" | "doa" | "dzikir">("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<DoaDzikirItem | null>(null);
  const [copied, setCopied] = useState(false);

  const trimmed = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filterType !== "all" && item.type !== filterType) return false;
      if (!trimmed) return true;
      return (
        item.title.toLowerCase().includes(trimmed) ||
        item.source.toLowerCase().includes(trimmed) ||
        item.category.toLowerCase().includes(trimmed)
      );
    });
  }, [items, filterType, trimmed]);

  async function handleCopy(item: DoaDzikirItem) {
    const text = `${item.title}\n\n${item.arabic}\n\n${item.latin}\n\nArtinya: "${item.translation}" (${item.source})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Abaikan jika browser memblokir clipboard
    }
  }

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs">
        {/* Toolbar Filter Semua / Doa / Dzikir & Pencarian */}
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
                onClick={() => setFilterType(t.key)}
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

          <div className="flex w-full max-w-xs items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-1.5">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul atau sumber..."
              aria-label="Cari doa atau dzikir"
              className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Tabel dengan Scroll Vertikal di Dalam Card */}
        <div className="max-h-[440px] overflow-x-auto overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="w-20 px-5 py-3">Urutan</th>
                <th className="px-4 py-3">Judul &amp; Sumber</th>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((item, idx) => (
                <tr key={item.id} className="transition-colors hover:bg-[var(--bg-secondary)]/40">
                  <td className="px-5 py-3.5 font-mono text-xs text-[var(--text-muted)]">
                    #{idx + 1}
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
                      onClick={() => {
                        setCopied(false);
                        setSelected(item);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary)] transition hover:bg-[var(--accent-primary)] hover:text-[var(--accent-primary-foreground)]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Lihat</span>
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-xs text-[var(--text-muted)]">
                    Tidak ada bacaan yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Detail Doa / Dzikir */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doa-modal-title"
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

              <h3
                id="doa-modal-title"
                className="text-xl font-bold leading-snug text-[var(--text-primary)]"
              >
                {selected.title}
              </h3>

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

              <p className="text-justify text-sm leading-relaxed text-[var(--text-secondary)]">
                &ldquo;{selected.translation}&rdquo;
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Sumber: {selected.source || "—"}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(selected)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  >
                    {copied ? (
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
                  <Link
                    href={`/doa?item=${selected.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)]"
                  >
                    <span>Buka Halaman Doa</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
