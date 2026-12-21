"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  ExternalLink,
  MapPin,
  Maximize2,
  Megaphone,
  Mic2,
  Minimize2,
  Sparkles,
  UserCheck,
  Volume2,
} from "lucide-react";
import { SiteLogo } from "@/components/logo/site-logo";
import type { SiteLogoRecord } from "@/lib/logos/resolve";
import type { PrayerScheduleData } from "@/lib/prayer/schedule";

interface TvSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  imageUrl: string | null;
}

interface TvAnnouncement {
  id: string;
  title: string;
  content: string;
}

interface TvJumat {
  schedule_date: string;
  khatib: string;
  imam: string;
  muadzin: string;
  sermon_title: string;
}

interface TvDisplayClientProps {
  mosqueName: string;
  tagline: string;
  logos: SiteLogoRecord[];
  prayerSchedule: PrayerScheduleData | null;
  slides: TvSlide[];
  announcements: TvAnnouncement[];
  nextJumat: TvJumat | null;
}

function getJakartaNow() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const masehiStr = now.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  let hijriStr = "";
  try {
    hijriStr = new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", {
      timeZone: "Asia/Jakarta",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(now);
  } catch {
    hijriStr = "";
  }

  const hhmmParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const h = Number(hhmmParts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(hhmmParts.find((p) => p.type === "minute")?.value ?? 0);
  const s = Number(hhmmParts.find((p) => p.type === "second")?.value ?? 0);
  const totalSec = h * 3600 + m * 60 + s;

  return { timeStr, masehiStr, hijriStr, totalSec };
}

function parseTimeToSec(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 3600 + (m ?? 0) * 60;
}

function formatCountdown(diffSec: number): string {
  const safe = Math.max(0, diffSec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function formatJumatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1)).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function TvDisplayClient({
  mosqueName,
  tagline,
  logos,
  prayerSchedule,
  slides,
  announcements,
  nextJumat,
}: TvDisplayClientProps) {
  const router = useRouter();
  const [clock, setClock] = useState(getJakartaNow);
  const [slideIdx, setSlideIdx] = useState(0);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Update jam setiap detik
  useEffect(() => {
    const timer = setInterval(() => {
      setClock(getJakartaNow());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-rotasi slide visual setiap 7 detik
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [slides.length]);

  // Auto-rotasi pengumuman setiap 8 detik
  useEffect(() => {
    if (announcements.length <= 1) return;
    const timer = setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % announcements.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [announcements.length]);

  // Auto-refresh data server setiap 5 menit agar TV selalu sinkron dengan admin
  useEffect(() => {
    const timer = setInterval(() => {
      router.refresh();
    }, 5 * 60 * 1000);
    return () => clearInterval(timer);
  }, [router]);

  // Deteksi mode fullscreen (baik tombol maupun F11)
  useEffect(() => {
    function syncFullscreen() {
      const apiFull = Boolean(document.fullscreenElement);
      const f11Full =
        window.innerHeight === window.screen.height &&
        window.innerWidth === window.screen.width;
      setIsFullscreen(apiFull || f11Full);
    }
    syncFullscreen();
    document.addEventListener("fullscreenchange", syncFullscreen);
    window.addEventListener("resize", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      window.removeEventListener("resize", syncFullscreen);
    };
  }, []);

  const prayers = useMemo(() => {
    if (!prayerSchedule) return [];
    return prayerSchedule.times
      .filter((t) => t.isMain && /^\d{1,2}:\d{2}/.test(t.time))
      .map((t) => ({ key: t.key, label: t.label, time: t.time }));
  }, [prayerSchedule]);

  const nextPrayer = useMemo(() => {
    if (prayers.length === 0) return null;
    for (const p of prayers) {
      const target = parseTimeToSec(p.time);
      if (target > clock.totalSec) {
        return { ...p, diffSec: target - clock.totalSec };
      }
    }
    // Jika lewat Isya, hitung menuju Subuh esok hari
    const first = prayers[0];
    const targetTomorrow = parseTimeToSec(first.time) + 24 * 3600;
    return { ...first, diffSec: targetTomorrow - clock.totalSec };
  }, [prayers, clock.totalSec]);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Abaikan jika browser membatasi fullscreen
    }
  }

  const currentSlide = slides[slideIdx] ?? null;
  const tickerText =
    announcements.length > 0
      ? announcements.map((a) => `${a.title} — ${a.content}`).join("   •   ")
      : `Selamat datang di ${mosqueName}. Mari makmurkan masjid dengan sholat berjamaah.`;
  // Kecepatan baca siaran TV (~7 karakter/detik, minimal 45 detik agar nyaman dibaca)
  const marqueeDurationSec = Math.max(45, Math.round(tickerText.length / 7));

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-x-hidden bg-[#071310] text-white lg:h-screen lg:overflow-hidden">
      {/* Pola Geometris Islami */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23e0a94f' stroke-width='1'%3E%3Cpath d='M30 0l8.7 21.3L60 30l-21.3 8.7L30 60l-8.7-21.3L0 30l21.3-8.7z'/%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      {/* TOP BAR: Identitas Masjid & Jam Digital Besar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0b1c17]/90 px-5 py-3.5 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3.5">
          <SiteLogo slot="header" logos={logos} mosqueName={mosqueName} imgClassName="h-11 w-auto" />
          {tagline && (
            <p className="hidden border-l border-white/15 pl-3.5 text-xs text-emerald-100/75 md:block">
              {tagline}
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <div className="text-right">
            <div className="font-mono text-2xl font-extrabold tracking-wider text-[#f5d08a] tabular-nums sm:text-4xl">
              {clock.timeStr}
            </div>
            <div className="text-[11px] font-medium text-emerald-100/80 sm:text-xs">
              {clock.masehiStr}
              {clock.hijriStr ? ` · ${clock.hijriStr}` : ""}
            </div>
          </div>

          {!isFullscreen && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleFullscreen}
                title="Layar Penuh (F11)"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-emerald-100 transition hover:border-[#e0a94f] hover:text-[#f5d08a]"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <Link
                href="/"
                title="Kembali ke Portal"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-emerald-100 transition hover:border-emerald-400 hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Portal</span>
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* CENTER STAGE: Slide Visual + Countdown & Petugas Jumat */}
      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 gap-5 px-5 py-4 sm:px-8 lg:grid-cols-12 lg:items-stretch">
        {/* Kiri: Slide Foto Galeri & Agenda */}
        <section className="relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-2xl border border-[#e0a94f]/30 bg-[#0d211b] shadow-2xl lg:col-span-7">
          {currentSlide?.imageUrl ? (
            <img
              key={currentSlide.id}
              src={currentSlide.imageUrl}
              alt={currentSlide.title}
              className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#064e3b] via-[#0b2720] to-[#071310]">
              <Sparkles className="h-20 w-20 text-[#e0a94f]/25" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/10" />

          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 p-6">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e0a94f] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-950">
                <Sparkles className="h-3 w-3" />
                {currentSlide?.badge ?? "Portal Masjid"}
              </span>
              <h2 className="text-xl font-bold leading-snug text-white sm:text-2xl">
                {currentSlide?.title ?? mosqueName}
              </h2>
              {currentSlide?.subtitle && (
                <p className="flex items-center gap-1.5 text-xs text-emerald-100/85 sm:text-sm">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f5d08a]" />
                  <span>{currentSlide.subtitle}</span>
                </p>
              )}
            </div>

            {slides.length > 1 && (
              <div className="flex items-center gap-1.5">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === slideIdx ? "w-6 bg-[#e0a94f]" : "w-2 bg-white/35"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Kanan: Countdown Sholat + Petugas Jumat */}
        <section className="flex flex-col justify-between gap-4 lg:col-span-5">
          {/* Countdown Sholat Berikutnya */}
          <div className="overflow-hidden rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-[#0b2a22] to-[#0d1f1a] shadow-xl">
            <div className="h-1 w-full bg-[#e0a94f]" />
            {nextPrayer ? (
              <div className="flex items-center justify-between gap-4 p-5 sm:p-6">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#f5d08a]">
                    <Clock className="h-3.5 w-3.5" />
                    Menuju Sholat {nextPrayer.label}
                  </div>
                  <div className="mt-1 font-mono text-3xl font-extrabold tracking-wider text-white tabular-nums sm:text-4xl">
                    -{formatCountdown(nextPrayer.diffSec)}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-center">
                  <div className="text-[11px] uppercase tracking-wider text-emerald-100/70">
                    Waktu {nextPrayer.label}
                  </div>
                  <div className="font-mono text-2xl font-bold text-emerald-400">
                    {nextPrayer.time}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 text-center text-xs text-emerald-100/75">
                Koordinat lokasi masjid belum diatur di Pengaturan Situs untuk menampilkan jadwal
                sholat.
              </div>
            )}
          </div>

          {/* Petugas Sholat Jumat Pekan Ini */}
          <div className="flex flex-1 flex-col justify-start gap-4 rounded-2xl border border-[#e0a94f]/30 bg-[#0d1f1a] p-5 shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Mic2 className="h-4 w-4 text-[#f5d08a]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                  Petugas Sholat Jumat
                </h3>
              </div>
              {nextJumat && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#f5d08a]">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formatJumatDate(nextJumat.schedule_date)}
                </span>
              )}
            </div>

            {nextJumat ? (
              <div className="flex flex-1 flex-col justify-between gap-3">
                {nextJumat.sermon_title && (
                  <div className="rounded-xl border-l-4 border-[#e0a94f] bg-white/5 px-4 py-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#f5d08a]">
                      Tema Khutbah
                    </div>
                    <div className="mt-0.5 text-sm font-semibold leading-snug text-white">
                      {nextJumat.sermon_title}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3.5 py-2.5">
                    <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-100/70">
                      <Mic2 className="h-3.5 w-3.5 text-[#f5d08a]" />
                      Khatib
                    </span>
                    <span className="text-right text-sm font-bold text-white">
                      {nextJumat.khatib}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3.5 py-2.5">
                    <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-100/70">
                      <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                      Imam
                    </span>
                    <span className="text-right text-sm font-bold text-white">
                      {nextJumat.imam}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-3.5 py-2.5">
                    <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-emerald-100/70">
                      <Volume2 className="h-3.5 w-3.5 text-[#f5d08a]" />
                      Muadzin
                    </span>
                    <span className="text-right text-sm font-bold text-white">
                      {nextJumat.muadzin || "Petugas Tetap"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-emerald-100/60">
                Belum ada jadwal petugas Jumat yang diterbitkan.
              </div>
            )}
          </div>
        </section>
      </main>

      {/* BOTTOM: 5 Waktu Sholat + Running Pengumuman Full Width ala Berita TV */}
      <footer className="relative z-10 border-t border-white/10 bg-[#0b1c17]/95 pt-3.5">
        {/* 5 Waktu Sholat */}
        {prayers.length > 0 && (
          <div className="mx-auto grid max-w-7xl grid-cols-5 gap-2 px-5 pb-3.5 sm:gap-4 sm:px-8">
            {prayers.map((p) => {
              const isNext = nextPrayer?.key === p.key;
              return (
                <div
                  key={p.key}
                  className={`rounded-2xl border px-2 py-2.5 text-center transition sm:px-4 ${
                    isNext
                      ? "border-[#e0a94f] bg-emerald-600/25 shadow-lg"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  <div
                    className={`text-[11px] font-semibold uppercase tracking-wider sm:text-xs ${
                      isNext ? "text-[#f5d08a]" : "text-emerald-100/75"
                    }`}
                  >
                    {p.label}
                  </div>
                  <div className="mt-0.5 font-mono text-lg font-extrabold text-white sm:text-2xl">
                    {p.time}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Running Text Full Lebar ala Berita TV */}
        <div className="flex w-full items-center overflow-hidden border-t border-[#e0a94f]/30 bg-black/55">
          <div className="z-10 flex shrink-0 items-center gap-2 bg-[#e0a94f] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-md sm:px-6 sm:text-sm">
            <Megaphone className="h-4 w-4 shrink-0" />
            <span>{mosqueName}</span>
          </div>

          <div className="relative flex flex-1 overflow-hidden py-2.5">
            <div
              className="flex w-max whitespace-nowrap text-xs font-semibold tracking-wide text-emerald-50 sm:text-sm"
              style={{ animation: `tv-marquee ${marqueeDurationSec}s linear infinite` }}
            >
              <span className="px-8">{tickerText}</span>
              <span className="px-8" aria-hidden="true">
                {tickerText}
              </span>
            </div>
          </div>
        </div>

        <style>{`
          @keyframes tv-marquee {
            0% { transform: translateX(0%); }
            100% { transform: translateX(-50%); }
          }
        `}</style>
      </footer>
    </div>
  );
}
