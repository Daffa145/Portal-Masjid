"use client";

import { useEffect, useState } from "react";
import { Clock, Moon, Sun, Sunrise, Sunset } from "lucide-react";
import type { PrayerScheduleData, PrayerTimeItem } from "@/lib/prayer/schedule";

interface PrayerTimesSectionProps {
  schedule: PrayerScheduleData | null;
  mosqueName: string;
}

function getTimeInSeconds(timezone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: timezone,
  }).formatToParts(new Date());

  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const s = Number(parts.find((p) => p.type === "second")?.value ?? 0);
  return h * 3600 + m * 60 + s;
}

function toSeconds(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 3600 + (m || 0) * 60;
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function renderIcon(key: PrayerTimeItem["key"]) {
  switch (key) {
    case "Imsak":
    case "Fajr":
      return <Sunrise className="h-4 w-4" />;
    case "Sunrise":
    case "Dhuhr":
    case "Asr":
      return <Sun className="h-4 w-4" />;
    case "Maghrib":
      return <Sunset className="h-4 w-4" />;
    case "Isha":
      return <Moon className="h-4 w-4" />;
  }
}

export function PrayerTimesSection({ schedule, mosqueName }: PrayerTimesSectionProps) {
  const [nowSec, setNowSec] = useState<number | null>(null);

  useEffect(() => {
    if (!schedule) return;
    setNowSec(getTimeInSeconds(schedule.timezone));
    const timer = setInterval(() => {
      setNowSec(getTimeInSeconds(schedule.timezone));
    }, 1000);
    return () => clearInterval(timer);
  }, [schedule]);

  if (!schedule || schedule.times.length === 0) {
    return null;
  }

  let nextPrayer: PrayerTimeItem | null = null;
  let diffSeconds = 0;

  if (nowSec !== null) {
    const mainPrayers = schedule.times.filter((t) => t.isMain);
    const upcoming = mainPrayers.find((t) => toSeconds(t.time) > nowSec);
    if (upcoming) {
      nextPrayer = upcoming;
      diffSeconds = toSeconds(upcoming.time) - nowSec;
    } else if (mainPrayers.length > 0) {
      nextPrayer = mainPrayers[0];
      diffSeconds = 86400 - nowSec + toSeconds(mainPrayers[0].time);
    }
  }

  return (
    <section
      id="jadwal-sholat"
      className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-12 sm:px-6 lg:px-8"
    >
      <div
        className="overflow-hidden rounded-2xl border p-6 shadow-sm sm:p-7"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex flex-row items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)] sm:px-3 sm:py-1 sm:text-xs">
                <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                Jadwal Sholat Hari Ini
              </span>
              {schedule.hijriLabel && (
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] sm:px-3 sm:py-1 sm:text-xs">
                  {schedule.hijriLabel}
                </span>
              )}
            </div>
            <h2 className="mt-2 text-base font-bold tracking-tight text-[var(--text-primary)] sm:mt-2.5 sm:text-2xl">
              Waktu Sholat {mosqueName}
            </h2>
            <p className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)] sm:text-xs">
              {schedule.dateLabel} &bull; Metode Kemenag RI
            </p>
          </div>

          {nextPrayer && (
            <div className="shrink-0 rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 px-3 py-2 text-right sm:px-4 sm:py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] sm:text-[11px]">
                Menuju {nextPrayer.label}
              </p>
              <p className="font-mono text-sm font-bold tracking-wider text-[var(--accent-primary)] sm:text-xl">
                {formatCountdown(diffSeconds)}
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-nowrap gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-7 lg:gap-3 lg:overflow-visible lg:pb-0">
          {schedule.times.map((item) => {
            const isNext = nextPrayer?.key === item.key;
            return (
              <div
                key={item.key}
                className={`relative flex min-w-[106px] shrink-0 snap-start flex-col items-center justify-center rounded-xl border px-3 py-3.5 text-center transition lg:min-w-0 lg:py-4 ${
                  isNext
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10"
                    : "border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
                }`}
              >
                {isNext && (
                  <span className="mb-1.5 rounded-full bg-[var(--accent-primary)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-primary-foreground)]">
                    Berikutnya
                  </span>
                )}
                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold ${
                    isNext ? "text-[var(--accent-primary)]" : "text-[var(--text-secondary)]"
                  }`}
                >
                  {renderIcon(item.key)}
                  <span>{item.label}</span>
                </div>
                <p className="mt-1.5 font-mono text-xl font-bold tracking-wide text-[var(--text-primary)]">
                  {item.time}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
