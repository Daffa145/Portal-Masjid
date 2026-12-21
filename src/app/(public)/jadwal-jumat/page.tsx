import type { Metadata } from "next";
import { JadwalJumatClient, type PublicJumatItem } from "@/components/public/jadwal-jumat-client";
import { requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Jadwal Imam, Khatib & Muadzin",
  description:
    "Jadwal petugas Sholat Jumat (Khatib, Imam, dan Muadzin) beserta tema khutbah masjid.",
};

export default async function JadwalJumatPage() {
  await requirePublicNavActive("jadwal_jumat");
  const supabase = await createClient();

  const { data } = await supabase
    .from("jumat_schedules")
    .select("id, schedule_date, khatib, imam, muadzin, sermon_title, notes")
    .eq("is_published", true)
    .order("schedule_date", { ascending: false });

  return <JadwalJumatClient items={(data ?? []) as PublicJumatItem[]} />;
}
