import type { Metadata } from "next";
import { KegiatanListClient } from "@/components/public/kegiatan-list-client";
import { resolveLogoWithFallback } from "@/lib/logos/resolve";
import { getAllSiteLogos, getSiteSettings, requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; event?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const [settings, logos] = await Promise.all([getSiteSettings(), getAllSiteLogos()]);
  const fallbackOg = resolveLogoWithFallback(logos, "og_image", "light")?.public_url;

  if (params.event) {
    const supabase = await createClient();
    const { data: ev } = await supabase
      .from("events")
      .select("title, description, location, starts_at, image_url")
      .eq("id", params.event)
      .eq("is_published", true)
      .single();

    if (ev) {
      const dateStr = new Date(ev.starts_at).toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const timeStr = new Date(ev.starts_at).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const desc = `${dateStr} pukul ${timeStr} WIB · ${ev.location || settings.mosque_name}${
        ev.description ? ` — ${ev.description.slice(0, 120)}` : ""
      }`;
      const imageUrl = ev.image_url || fallbackOg;

      return {
        title: ev.title,
        description: desc,
        openGraph: {
          title: ev.title,
          description: desc,
          type: "article",
          images: imageUrl ? [{ url: imageUrl, width: 1200, height: 630, alt: ev.title }] : undefined,
        },
        twitter: {
          card: "summary_large_image",
          title: ev.title,
          description: desc,
          images: imageUrl ? [imageUrl] : undefined,
        },
      };
    }
  }

  return {
    title: "Kegiatan & Kajian Masjid",
    description: "Jadwal kajian rutin, tabligh akbar, dan agenda kemakmuran masjid.",
    openGraph: {
      title: `Kegiatan & Kajian | ${settings.mosque_name}`,
      description: "Jadwal kajian rutin, tabligh akbar, dan agenda kemakmuran masjid.",
      images: fallbackOg ? [{ url: fallbackOg, width: 1200, height: 630 }] : undefined,
    },
  };
}

export default async function KegiatanPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; event?: string }>;
}) {
  await requirePublicNavActive("kegiatan");

  const params = await searchParams;
  const supabase = await createClient();

  const { data } = await supabase
    .from("events")
    .select("id, title, description, location, starts_at, image_url")
    .eq("is_published", true)
    .order("starts_at", { ascending: false });

  return (
    <KegiatanListClient
      events={data ?? []}
      initialQuery={params.q ?? ""}
      initialEventId={params.event}
    />
  );
}
