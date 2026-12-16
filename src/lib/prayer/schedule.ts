export interface PrayerTimeItem {
  key: "Imsak" | "Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";
  label: string;
  time: string;
  isMain: boolean;
}

export interface PrayerScheduleData {
  dateLabel: string;
  hijriLabel: string;
  timezone: string;
  times: PrayerTimeItem[];
}

function cleanTime(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s*\(.*?\)\s*$/, "").trim();
}

export async function getPrayerSchedule(
  latitude: number | null,
  longitude: number | null
): Promise<PrayerScheduleData | null> {
  if (
    latitude === null ||
    longitude === null ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }

  try {
    const url = `https://api.aladhan.com/v1/timings?latitude=${encodeURIComponent(
      latitude
    )}&longitude=${encodeURIComponent(longitude)}&method=20`;

    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return null;
    const json = await res.json();
    const timings = json?.data?.timings;
    const dateInfo = json?.data?.date;
    const timezone =
      typeof json?.data?.meta?.timezone === "string"
        ? json.data.meta.timezone
        : "Asia/Jakarta";

    if (!timings) return null;

    const rawTimes: PrayerTimeItem[] = [
      { key: "Imsak", label: "Imsak", time: cleanTime(timings.Imsak), isMain: false },
      { key: "Fajr", label: "Subuh", time: cleanTime(timings.Fajr), isMain: true },
      { key: "Sunrise", label: "Terbit", time: cleanTime(timings.Sunrise), isMain: false },
      { key: "Dhuhr", label: "Dzuhur", time: cleanTime(timings.Dhuhr), isMain: true },
      { key: "Asr", label: "Ashar", time: cleanTime(timings.Asr), isMain: true },
      { key: "Maghrib", label: "Maghrib", time: cleanTime(timings.Maghrib), isMain: true },
      { key: "Isha", label: "Isya", time: cleanTime(timings.Isha), isMain: true },
    ];
    const times = rawTimes.filter((t) => /^\d{2}:\d{2}$/.test(t.time));

    if (times.length === 0) return null;

    const dateLabel = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: timezone,
    }).format(new Date());

    const hijriDay = dateInfo?.hijri?.day;
    const hijriMonth = dateInfo?.hijri?.month?.en;
    const hijriYear = dateInfo?.hijri?.year;
    const hijriLabel =
      hijriDay && hijriMonth && hijriYear
        ? `${hijriDay} ${hijriMonth} ${hijriYear} H`
        : "";

    return {
      dateLabel,
      hijriLabel,
      timezone,
      times,
    };
  } catch {
    return null;
  }
}
