"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Mic2,
  Search,
  Sparkles,
  UserCheck,
  Volume2,
  X,
} from "lucide-react";

export interface PublicJumatItem {
  id: string;
  schedule_date: string;
  khatib: string;
  imam: string;
  muadzin: string;
  sermon_title: string;
  notes: string;
}

const PAGE_SIZE = 12;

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

export function JadwalJumatClient({ items }: { items: PublicJumatItem[] }) {
  const [filterTime, setFilterTime] = useState<"all" | "upcoming" | "past">("all");
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const todayIso = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const trimmed = query.trim().toLowerCase();

  // Jadwal terdekat yang akan datang (untuk kartu sorotan utama)
  const nextUpcoming = useMemo(() => {
    const upcoming = items
      .filter((i) => i.schedule_date >= todayIso)
      .sort((a, b) => a.schedule_date.localeCompare(b.schedule_date));
    return upcoming[0] ?? null;
  }, [items, todayIso]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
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
  }, [items, filterTime, trimmed, todayIso]);

  const gridSource = useMemo(() => {
    if (!trimmed && filterTime === "all" && nextUpcoming) {
      return filtered.filter((i) => i.id !== nextUpcoming.id);
    }
    return filtered;
  }, [filtered, trimmed, filterTime, nextUpcoming]);

  const totalPages = Math.max(1, Math.ceil(gridSource.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paged = gridSource.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="pb-16">
      {/* Banner Header */}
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
            <Mic2 className="h-3.5 w-3.5" />
            Petugas Ibadah
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Jadwal Imam, Khatib &amp; Muadzin
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
            Daftar petugas pelaksanaan Sholat Jumat beserta tema khutbah pilihan untuk jamaah masjid.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-6xl space-y-8 px-4 sm:px-6">
        {/* Sorotan Jumat Terdekat */}
        {!trimmed && filterTime === "all" && safePage === 1 && nextUpcoming && (
          <section className="relative overflow-hidden rounded-2xl border border-[var(--accent-gold)]/40 bg-[var(--bg-card)] shadow-md">
            <div aria-hidden="true" className="h-1 w-full bg-[var(--accent-gold)]" />

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-gold)] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  Jumat Terdekat
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-1 text-xs font-semibold text-[var(--text-primary)]">
                  <CalendarDays className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                  {formatIndoDate(nextUpcoming.schedule_date)}
                </span>
              </div>

              {nextUpcoming.sermon_title && (
                <div className="mt-5 rounded-2xl border-l-4 border-[var(--accent-gold)] bg-[var(--bg-secondary)]/60 px-5 py-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
                    Tema Khutbah Jumat
                  </div>
                  <h2 className="mt-1 text-xl font-bold leading-snug text-[var(--text-primary)] sm:text-2xl">
                    &ldquo;{nextUpcoming.sermon_title}&rdquo;
                  </h2>
                </div>
              )}

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                    <Mic2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Khatib
                    </div>
                    <div className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {nextUpcoming.khatib}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                    <UserCheck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Imam
                    </div>
                    <div className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {nextUpcoming.imam}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 p-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                    <Volume2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Muadzin / Bilal
                    </div>
                    <div className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {nextUpcoming.muadzin || "Petugas Tetap"}
                    </div>
                  </div>
                </div>
              </div>

              {nextUpcoming.notes && (
                <p className="mt-4 text-xs font-medium text-[var(--text-secondary)]">
                  Catatan: {nextUpcoming.notes}
                </p>
              )}
            </div>
          </section>
        )}

        {/* Toolbar Filter & Pencarian */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-xs">
              <CalendarDays className="h-4 w-4 text-[var(--accent-gold)]" />
              <span>{filtered.length} Jadwal Jumat</span>
            </div>

            <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 text-xs shadow-xs">
              {(
                [
                  { key: "all", label: "Semua" },
                  { key: "upcoming", label: "Akan Datang" },
                  { key: "past", label: "Selesai" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFilterTime(tab.key);
                    setCurrentPage(1);
                  }}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    filterTime === tab.key
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex w-full max-w-sm items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 shadow-xs focus-within:border-[var(--accent-primary)]">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama khatib, imam, atau tema..."
              aria-label="Cari jadwal imam dan khatib"
              className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCurrentPage(1);
                }}
                aria-label="Hapus pencarian"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Grid Jadwal */}
        {paged.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {paged.map((item) => {
              const isUpcoming = item.schedule_date >= todayIso;
              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/50 hover:shadow-lg"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {formatIndoDate(item.schedule_date)}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isUpcoming
                            ? "bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"
                            : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                        }`}
                      >
                        {isUpcoming ? "Akan Datang" : "Selesai"}
                      </span>
                    </div>

                    {item.sermon_title && (
                      <div className="flex items-start gap-2 rounded-xl bg-[var(--bg-secondary)]/60 p-3">
                        <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                        <p className="line-clamp-2 text-xs font-semibold leading-relaxed text-[var(--text-primary)]">
                          {item.sermon_title}
                        </p>
                      </div>
                    )}

                    <div className="space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--text-muted)]">Khatib</span>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {item.khatib}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--text-muted)]">Imam</span>
                        <span className="font-semibold text-[var(--text-primary)]">
                          {item.imam}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--text-muted)]">Muadzin</span>
                        <span className="font-medium text-[var(--text-secondary)]">
                          {item.muadzin || "Petugas Tetap"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {item.notes && (
                    <p className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
                      {item.notes}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        ) : !nextUpcoming || trimmed || filterTime !== "all" ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-12 text-center">
            <Mic2 className="h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              {trimmed
                ? "Tidak ada jadwal yang cocok dengan pencarian Anda."
                : "Belum ada jadwal imam, khatib & muadzin yang diterbitkan."}
            </p>
          </div>
        ) : null}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
            <span className="text-[var(--text-muted)]">
              Menampilkan {(safePage - 1) * PAGE_SIZE + 1}&ndash;
              {Math.min(safePage * PAGE_SIZE, gridSource.length)} dari {gridSource.length} jadwal
            </span>
            <nav aria-label="Pagination jadwal jumat" className="flex items-center gap-1">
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
      </div>
    </div>
  );
}
