import type { Metadata } from "next";
import { DoaDzikirClient, type DoaDzikirItem } from "@/components/public/doa-dzikir-client";
import { requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Doa & Dzikir Harian",
  description:
    "Kumpulan doa harian dan dzikir pagi, petang, serta setelah sholat lengkap dengan bacaan Arab, latin, arti, dan penghitung dzikir.",
};

export default async function DoaPage({
  searchParams,
}: {
  searchParams: Promise<{ item?: string }>;
}) {
  await requirePublicNavActive("doa");
  const params = await searchParams;
  const supabase = await createClient();

  const { data } = await supabase
    .from("doa_dzikir")
    .select("id, type, category, title, arabic, latin, translation, source, repeat_count")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  return <DoaDzikirClient items={(data ?? []) as DoaDzikirItem[]} initialItemId={params.item} />;
}
