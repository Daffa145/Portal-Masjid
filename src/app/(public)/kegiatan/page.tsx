import type { Metadata } from "next";
import { KegiatanListClient } from "@/components/public/kegiatan-list-client";
import { requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Kegiatan & Kajian Masjid",
  description: "Jadwal kajian rutin, tabligh akbar, dan agenda kemakmuran masjid.",
};

export default async function KegiatanPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requirePublicNavActive("kegiatan");

  const params = await searchParams;
  const supabase = await createClient();

  const { data } = await supabase
    .from("events")
    .select("id, title, description, location, starts_at, image_url")
    .eq("is_published", true)
    .order("starts_at", { ascending: false });

  return <KegiatanListClient events={data ?? []} initialQuery={params.q ?? ""} />;
}
