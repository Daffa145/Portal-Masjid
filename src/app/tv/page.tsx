import type { Metadata } from "next";
import { TvDisplayClient } from "@/components/public/tv-display-client";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";
import { getPrayerSchedule } from "@/lib/prayer/schedule";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mode Layar TV Masjid",
  description: "Tampilan layar penuh jadwal sholat, countdown, dan informasi masjid untuk TV.",
  robots: { index: false, follow: false },
};

export default async function MasjidTvPage() {
  const [settings, logos] = await Promise.all([getSiteSettings(), getAllSiteLogos()]);
  const supabase = await createClient();
  const todayJakarta = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

  const [prayerSchedule, announcementsRes, eventsRes, galleryRes, jumatRes] = await Promise.all([
    getPrayerSchedule(settings.latitude, settings.longitude),
    supabase
      .from("announcements")
      .select("id, title, content, starts_at, ends_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("events")
      .select("id, title, location, starts_at, image_url")
      .eq("is_published", true)
      .order("starts_at", { ascending: true })
      .limit(4),
    supabase
      .from("gallery")
      .select("id, title, caption, image_url")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(4),
    supabase
      .from("jumat_schedules")
      .select("schedule_date, khatib, imam, muadzin, sermon_title")
      .eq("is_published", true)
      .gte("schedule_date", todayJakarta)
      .order("schedule_date", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const announcements = (announcementsRes.data ?? []).filter((a) => {
    if (a.starts_at && todayJakarta < a.starts_at) return false;
    if (a.ends_at && todayJakarta > a.ends_at) return false;
    return true;
  });

  const eventSlides = (eventsRes.data ?? []).map((ev) => ({
    id: `ev-${ev.id}`,
    badge: "Agenda Kegiatan",
    title: ev.title,
    subtitle: `${new Date(ev.starts_at).toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })} · ${ev.location || "Masjid"}`,
    imageUrl: ev.image_url,
  }));

  const gallerySlides = (galleryRes.data ?? []).map((g) => ({
    id: `gal-${g.id}`,
    badge: "Galeri Masjid",
    title: g.title,
    subtitle: g.caption || settings.mosque_name,
    imageUrl: g.image_url,
  }));

  return (
    <TvDisplayClient
      mosqueName={settings.mosque_name}
      tagline={settings.tagline}
      logos={logos}
      prayerSchedule={prayerSchedule}
      slides={[...eventSlides, ...gallerySlides]}
      announcements={announcements.map((a) => ({
        id: a.id,
        title: a.title,
        content: a.content,
      }))}
      nextJumat={jumatRes.data ?? null}
    />
  );
}
