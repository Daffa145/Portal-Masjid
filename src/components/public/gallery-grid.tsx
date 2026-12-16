"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Images, Maximize2, Search, X } from "lucide-react";

interface GalleryItem {
  id: string;
  title: string;
  image_url: string;
  caption: string;
}

const PAGE_SIZE = 6;

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const trimmed = query.trim().toLowerCase();
  const filteredItems = useMemo(() => {
    if (!trimmed) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(trimmed) ||
        item.caption.toLowerCase().includes(trimmed)
    );
  }, [items, trimmed]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pagedItems = filteredItems.slice(pageStart, pageStart + PAGE_SIZE);

  const safeSpotlightIndex =
    pagedItems.length > 0 ? spotlightIndex % pagedItems.length : 0;

  useEffect(() => {
    if (trimmed || safePage !== 1 || pagedItems.length < 3 || selectedIndex !== null || paused) {
      return;
    }
    const timer = setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % pagedItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [trimmed, safePage, pagedItems.length, selectedIndex, paused]);

  const selected =
    selectedIndex !== null && filteredItems[selectedIndex]
      ? filteredItems[selectedIndex]
      : null;

  useEffect(() => {
    if (selectedIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedIndex(null);
      } else if (e.key === "ArrowRight") {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length
        );
      } else if (e.key === "ArrowLeft") {
        setSelectedIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedIndex, filteredItems.length]);

  return (
    <>
      {/* Toolbar Pencarian & Jumlah Foto */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-xs">
          <Images className="h-4 w-4 text-[var(--accent-gold)]" />
          <span>{filteredItems.length} Dokumentasi Foto</span>
        </div>

        <div className="flex w-full max-w-sm items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 shadow-xs focus-within:border-[var(--accent-primary)]">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCurrentPage(1);
              setSelectedIndex(null);
            }}
            placeholder="Cari momen atau kegiatan..."
            aria-label="Cari foto galeri"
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
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {pagedItems.length > 0 ? (
        <div className="space-y-6">
          {!trimmed && safePage === 1 && pagedItems.length >= 3 ? (
            <>
              {/* Bento Spotlight Layout dengan Sorotan Utama otomatis berganti */}
              <div
                className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:auto-rows-[220px]"
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
              >
                {[0, 1, 2].map((offset) => {
                  const actualIdx = (safeSpotlightIndex + offset) % pagedItems.length;
                  const item = pagedItems[actualIdx];
                  const isHero = offset === 0;
                  return (
                    <button
                      key={`${item.id}-${offset}`}
                      type="button"
                      onClick={() => setSelectedIndex(pageStart + actualIdx)}
                      className={`group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/80 hover:shadow-xl ${
                        isHero
                          ? "h-72 sm:col-span-2 sm:h-80 lg:col-span-2 lg:row-span-2 lg:h-full"
                          : "h-60 lg:h-full"
                      }`}
                    >
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                      />
                      {isHero && (
                        <span className="absolute left-4 top-4 rounded-full bg-[var(--accent-gold)] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white shadow-xs">
                          Sorotan Utama
                        </span>
                      )}
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                        <Maximize2 className="h-3 w-3" />
                        Perbesar
                      </span>
                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                        <div className="min-w-0">
                          <h2
                            className={`font-bold leading-snug text-white ${
                              isHero ? "text-lg sm:text-2xl" : "text-base"
                            }`}
                          >
                            {item.title}
                          </h2>
                          {item.caption && (
                            <p
                              className={`mt-1 text-white/85 ${
                                isHero ? "line-clamp-2 text-sm" : "line-clamp-1 text-xs"
                              }`}
                            >
                              {item.caption}
                            </p>
                          )}
                        </div>
                        {isHero && (
                          <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                            {pagedItems.map((dotItem, dotIdx) => (
                              <span
                                key={dotItem.id}
                                className={`h-1.5 rounded-full transition-all ${
                                  dotIdx === safeSpotlightIndex
                                    ? "w-5 bg-[var(--accent-gold)]"
                                    : "w-1.5 bg-white/50"
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Grid Foto Lainnya */}
              {pagedItems.length > 3 && (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {pagedItems.slice(3).map((item, offset) => {
                    const idx = pageStart + offset + 3;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent-gold)]/70 hover:shadow-lg"
                      >
                        <div className="relative h-60 w-full overflow-hidden bg-[var(--bg-secondary)]">
                          <img
                            src={item.image_url}
                            alt={item.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-90"
                          />
                          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                            <Maximize2 className="h-3 w-3" />
                            Perbesar
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="h-0.5 w-full bg-[var(--accent-gold)]/40 transition-colors group-hover:bg-[var(--accent-gold)]"
                        />
                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            <h2 className="text-base font-bold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                              {item.title}
                            </h2>
                            {item.caption && (
                              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                                {item.caption}
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {pagedItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedIndex(pageStart + idx)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent-gold)]/70 hover:shadow-lg"
                >
                  <div className="relative h-60 w-full overflow-hidden bg-[var(--bg-secondary)]">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-90"
                    />
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                      <Maximize2 className="h-3 w-3" />
                      Perbesar
                    </span>
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-0.5 w-full bg-[var(--accent-gold)]/40 transition-colors group-hover:bg-[var(--accent-gold)]"
                  />
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h2 className="text-base font-bold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                        {item.title}
                      </h2>
                      {item.caption && (
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Pagination (6 foto per halaman) */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
              <span className="text-[var(--text-muted)]">
                Menampilkan {pageStart + 1}&ndash;
                {Math.min(pageStart + PAGE_SIZE, filteredItems.length)} dari {filteredItems.length} foto
              </span>
              <nav aria-label="Pagination galeri" className="flex items-center gap-1">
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
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-12 text-center text-sm text-[var(--text-secondary)]">
          Tidak ada foto yang cocok dengan pencarian Anda.
        </div>
      )}

      {selected &&
        selectedIndex !== null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
            onClick={() => setSelectedIndex(null)}
            role="dialog"
            aria-modal="true"
            aria-label={selected.title}
          >
            <div
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                aria-label="Tutup pratinjau"
                className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black/85"
              >
                <X className="h-4 w-4" />
              </button>

              {filteredItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex(
                        (selectedIndex - 1 + filteredItems.length) %
                          filteredItems.length
                      )
                    }
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-[var(--accent-primary)]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((selectedIndex + 1) % filteredItems.length)
                    }
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-[var(--accent-primary)]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              <img
                src={selected.image_url}
                alt={selected.title}
                className="max-h-[72vh] w-full bg-black object-contain"
              />
              <div className="flex items-start justify-between gap-4 border-t border-[var(--border-subtle)] p-5">
                <div>
                  <h3 className="text-lg font-bold text-[var(--text-primary)]">
                    {selected.title}
                  </h3>
                  {selected.caption && (
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      {selected.caption}
                    </p>
                  )}
                </div>
                <span className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                  {selectedIndex + 1} / {filteredItems.length}
                </span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
