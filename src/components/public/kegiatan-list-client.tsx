"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  MapPin,
  MessageCircle,
  Search,
  Share2,
  Sparkles,
  X,
} from "lucide-react";

export interface PublicKegiatanItem {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  ends_at?: string | null;
  image_url: string | null;
}

type StatusFilter = "all" | "upcoming" | "past";
const PAGE_SIZE = 7;

function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatEventTime(startsAt: string, endsAt?: string | null): string {
  const start = new Date(startsAt).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (!endsAt) return `${start} WIB`;
  const end = new Date(endsAt).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${start} – ${end} WIB`;
}

export function KegiatanListClient({
  events,
  initialQuery = "",
  initialEventId,
}: {
  events: PublicKegiatanItem[];
  initialQuery?: string;
  initialEventId?: string;
}) {
  const initialTarget = initialEventId ? events.find((e) => e.id === initialEventId) : undefined;

  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState<PublicKegiatanItem | null>(
    initialTarget ?? null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialTarget) {
      setSelectedEvent(initialTarget);
    }
  }, [initialTarget]);

  const nowMs = Date.now();
  const trimmed = query.trim().toLowerCase();

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const startMs = new Date(ev.starts_at).getTime();
      const isUpcoming = startMs >= nowMs;
      if (statusFilter === "upcoming" && !isUpcoming) return false;
      if (statusFilter === "past" && isUpcoming) return false;

      if (!trimmed) return true;
      return (
        ev.title.toLowerCase().includes(trimmed) ||
        (ev.description ?? "").toLowerCase().includes(trimmed) ||
        (ev.location ?? "").toLowerCase().includes(trimmed)
      );
    });
  }, [events, statusFilter, trimmed, nowMs]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedEvents = filteredEvents.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const showFeatured = !trimmed && statusFilter === "all" && safePage === 1 && pagedEvents.length > 0;
  const featuredEvent = showFeatured ? pagedEvents[0] : null;
  const gridEvents = showFeatured ? pagedEvents.slice(1) : pagedEvents;

  function handleSearchChange(val: string) {
    setQuery(val);
    setCurrentPage(1);
  }

  function handleFilterChange(next: StatusFilter) {
    setStatusFilter(next);
    setCurrentPage(1);
  }

  function buildShareData(ev: PublicKegiatanItem) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/kegiatan?event=${ev.id}`;
    const dateStr = formatEventDate(ev.starts_at);
    const timeStr = formatEventTime(ev.starts_at, ev.ends_at);
    const loc = ev.location || "Masjid";
    const text = `*${ev.title}*\n📅 ${dateStr}\n⏰ ${timeStr}\n📍 ${loc}${
      ev.description ? `\n\n${ev.description}` : ""
    }\n\nLihat detail & foto kegiatan:\n${url}`;
    return { url, text };
  }

  async function handleNativeShare(ev: PublicKegiatanItem) {
    const { url, text } = buildShareData(ev);
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        if (ev.image_url && typeof navigator.canShare === "function") {
          const res = await fetch(ev.image_url).catch(() => null);
          if (res && res.ok) {
            const blob = await res.blob();
            const ext = blob.type.includes("png") ? "png" : "jpg";
            const file = new File([blob], `kegiatan.${ext}`, { type: blob.type || "image/jpeg" });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ title: ev.title, text, url, files: [file] });
              return;
            }
          }
        }
        await navigator.share({ title: ev.title, text, url });
        return;
      } catch {
        // User membatalkan atau browser tidak mendukung file share
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  async function handleCopyShareLink(ev: PublicKegiatanItem) {
    const { url } = buildShareData(ev);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(ev.id);
      setTimeout(() => setCopiedId((prev) => (prev === ev.id ? null : prev)), 2000);
    } catch {
      // Abaikan jika browser memblokir clipboard
    }
  }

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
            <CalendarDays className="h-3.5 w-3.5" />
            Agenda &amp; Kajian
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Kegiatan &amp; Kajian Masjid
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
            Jadwal kajian rutin, tabligh akbar, pembinaan remaja, dan berbagai agenda kemakmuran masjid.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-6xl space-y-8 px-4 sm:px-6">
        {/* Toolbar Informasi Jumlah, Filter Status & Pencarian Live */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-xs">
              <CalendarDays className="h-4 w-4 text-[var(--accent-gold)]" />
              <span>{filteredEvents.length} Kegiatan &amp; Kajian</span>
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
                  onClick={() => handleFilterChange(tab.key)}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    statusFilter === tab.key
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
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari judul, lokasi, atau materi..."
              aria-label="Cari kegiatan atau kajian"
              className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="Hapus pencarian"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Sorotan Utama */}
        {featuredEvent && (
          <button
            type="button"
            onClick={() => setSelectedEvent(featuredEvent)}
            className="group relative grid w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/50 hover:shadow-xl md:grid-cols-12"
          >
            <div className="relative h-64 overflow-hidden bg-[#064e3b] md:col-span-7 md:h-80">
              {featuredEvent.image_url ? (
                <img
                  src={featuredEvent.image_url}
                  alt={featuredEvent.title}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#042f24]">
                  <CalendarDays className="h-14 w-14 text-emerald-200/40" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-black/20" />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-gold)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-950 shadow-sm">
                <Sparkles className="h-3 w-3" />
                Sorotan Kegiatan
              </span>
            </div>

            <div className="flex flex-col justify-between p-6 md:col-span-5 md:p-8">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-[var(--accent-primary)]/10 px-2.5 py-0.5 font-semibold text-[var(--accent-primary)]">
                    {new Date(featuredEvent.starts_at).getTime() >= nowMs
                      ? "Akan Datang"
                      : "Selesai"}
                  </span>
                  <span className="font-medium text-[var(--text-primary)]/80">
                    {formatEventDate(featuredEvent.starts_at)}
                  </span>
                </div>

                <h2 className="text-xl font-bold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)] sm:text-2xl">
                  {featuredEvent.title}
                </h2>

                {featuredEvent.description && (
                  <p className="line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {featuredEvent.description}
                  </p>
                )}
              </div>

              <div className="mt-6 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-xs font-medium text-[var(--text-primary)]/85">
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" />
                  <span>{formatEventTime(featuredEvent.starts_at, featuredEvent.ends_at)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                  <span className="truncate">{featuredEvent.location || "Masjid"}</span>
                </div>
              </div>
            </div>
          </button>
        )}

        {/* Grid Kartu Kegiatan */}
        {gridEvents.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gridEvents.map((ev) => {
              const isUpcoming = new Date(ev.starts_at).getTime() >= nowMs;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEvent(ev)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent-gold)]/50 hover:shadow-lg"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-[#064e3b]">
                    {ev.image_url ? (
                      <img
                        src={ev.image_url}
                        alt={ev.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#042f24]">
                        <CalendarDays className="h-10 w-10 text-emerald-200/40" />
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
                    />
                    <span
                      className={`absolute left-3.5 top-3.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs ${
                        isUpcoming
                          ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                          : "bg-black/60 text-white/90 backdrop-blur-xs"
                      }`}
                    >
                      {isUpcoming ? "Akan Datang" : "Selesai"}
                    </span>
                    <span className="absolute bottom-3 left-3.5 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                      {formatEventDate(ev.starts_at)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div className="space-y-2">
                      <h3 className="line-clamp-2 text-base font-bold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                        {ev.title}
                      </h3>
                      {ev.description && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {ev.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs font-medium text-[var(--text-primary)]/85">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" />
                        <span>{formatEventTime(ev.starts_at, ev.ends_at)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                        <span className="truncate">{ev.location || "Masjid"}</span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : !featuredEvent ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-12 text-center">
            <CalendarDays className="h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              {trimmed
                ? "Tidak ada kegiatan atau kajian yang cocok dengan pencarian Anda."
                : "Belum ada kegiatan atau kajian yang diterbitkan."}
            </p>
          </div>
        ) : null}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
            <span className="text-[var(--text-muted)]">
              Menampilkan {(safePage - 1) * PAGE_SIZE + 1}&ndash;
              {Math.min(safePage * PAGE_SIZE, filteredEvents.length)} dari {filteredEvents.length}{" "}
              kegiatan
            </span>
            <nav aria-label="Pagination kegiatan" className="flex items-center gap-1">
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

      {/* Modal Detail Kegiatan (Tampilan Mewah + Fitur Share) */}
      {selectedEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kegiatan-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--accent-gold)]/30 bg-[var(--bg-card)] shadow-2xl sm:max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              aria-label="Tutup detail kegiatan"
              className="absolute right-3 top-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition hover:bg-black/80 sm:right-4 sm:top-4 sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Hero Gambar dengan Overlay & Badge */}
            <div className="relative h-44 w-full overflow-hidden bg-[#064e3b] sm:h-72">
              {selectedEvent.image_url ? (
                <img
                  src={selectedEvent.image_url}
                  alt={selectedEvent.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#042f24]">
                  <CalendarDays className="h-14 w-14 text-emerald-200/40 sm:h-16 sm:w-16" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

              <div className="absolute bottom-3 left-4 right-4 z-10 flex flex-wrap items-center gap-1.5 sm:bottom-4 sm:left-6 sm:right-6 sm:gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm sm:px-3 sm:py-1 sm:text-xs ${
                    new Date(selectedEvent.starts_at).getTime() >= nowMs
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                      : "bg-black/65 text-white/90 backdrop-blur-xs"
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {new Date(selectedEvent.starts_at).getTime() >= nowMs ? "Akan Datang" : "Selesai"}
                </span>
                <span className="rounded-full border border-[var(--accent-gold)]/40 bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-[#f5d08a] backdrop-blur-xs sm:px-3 sm:py-1 sm:text-xs">
                  {formatEventDate(selectedEvent.starts_at)}
                </span>
              </div>
            </div>

            {/* Garis Aksen Emas */}
            <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[var(--accent-gold)] to-transparent opacity-70" />

            <div className="space-y-3.5 p-4 sm:space-y-5 sm:p-7">
              <h2
                id="kegiatan-modal-title"
                className="text-lg font-bold leading-snug text-[var(--text-primary)] sm:text-2xl"
              >
                {selectedEvent.title}
              </h2>

              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-2.5 sm:gap-3 sm:rounded-2xl sm:p-3.5">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] sm:h-9 sm:w-9 sm:rounded-xl">
                    <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] sm:text-[11px]">
                      Waktu
                    </div>
                    <div className="truncate text-[11px] font-semibold text-[var(--text-primary)] sm:text-xs">
                      {formatEventTime(selectedEvent.starts_at, selectedEvent.ends_at)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-2.5 sm:gap-3 sm:rounded-2xl sm:p-3.5">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] sm:h-9 sm:w-9 sm:rounded-xl">
                    <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] sm:text-[11px]">
                      Lokasi
                    </div>
                    <div className="truncate text-[11px] font-semibold text-[var(--text-primary)] sm:text-xs">
                      {selectedEvent.location || "Masjid"}
                    </div>
                  </div>
                </div>
              </div>

              {selectedEvent.description && (
                <div className="max-h-28 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-3 sm:max-h-none sm:rounded-2xl sm:p-5">
                  <p className="whitespace-pre-line text-justify text-xs font-medium leading-relaxed text-[var(--text-primary)]/95 sm:text-sm">
                    {selectedEvent.description}
                  </p>
                </div>
              )}

              {/* Bar Bagikan */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] pt-3 sm:gap-3 sm:pt-4">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)] sm:text-xs">
                  Bagikan info kegiatan ini:
                </span>
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => handleNativeShare(selectedEvent)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)] sm:px-3.5 sm:py-2"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Bagikan</span>
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      buildShareData(selectedEvent).text
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-300 sm:px-3.5 sm:py-2"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(selectedEvent)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)] sm:px-3.5 sm:py-2"
                  >
                    {copiedId === selectedEvent.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
