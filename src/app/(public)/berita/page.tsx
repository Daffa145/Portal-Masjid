import type { Metadata } from "next";
import { BeritaListClient } from "@/components/public/berita-list-client";
import { requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Berita & Artikel Masjid",
  description: "Kabar terkini, kajian keislaman, dan laporan program kemakmuran masjid.",
};

export default async function BeritaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requirePublicNavActive("berita");

  const params = await searchParams;
  const supabase = await createClient();

  const { data } = await supabase
    .from("posts")
    .select("id, title, slug, category, excerpt, cover_url, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  return <BeritaListClient posts={data ?? []} initialQuery={params.q ?? ""} />;
}
