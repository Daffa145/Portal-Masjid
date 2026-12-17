import type { Metadata } from "next";
import { Images } from "lucide-react";
import { GalleryGrid } from "@/components/public/gallery-grid";
import { requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Galeri Masjid",
  description: "Dokumentasi foto kegiatan ibadah, kajian, dan fasilitas masjid.",
};

export default async function PublicGalleryPage() {
  await requirePublicNavActive("galeri");
  const supabase = await createClient();
  const { data: items } = await supabase
    .from("gallery")
    .select("id, title, image_url, caption")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  return (
    <div>
      {/* Header Banner (Adaptif Light & Dark) */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)] dark:bg-gradient-to-b dark:from-[#0b1f1a] dark:via-[#0e2922] dark:to-[#0b1412] dark:text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14] dark:opacity-[0.07]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23b47b2b' stroke-width='1'%3E%3Cpath d='M30 0l8.7 21.3L60 30l-21.3 8.7L30 60l-8.7-21.3L0 30l21.3-8.7z'/%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
            <Images className="h-3.5 w-3.5" />
            Dokumentasi Kegiatan
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] dark:text-white sm:text-4xl">
            Galeri Masjid
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--text-secondary)] dark:text-emerald-100/80 sm:text-base">
            Kumpulan momen kegiatan ibadah, kajian, dan fasilitas masjid.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-6xl px-4 pb-16 sm:px-6">
        {items && items.length > 0 ? (
          <GalleryGrid items={items} />
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-12 text-center">
            <Images className="h-8 w-8 text-[var(--text-muted)]" />
            <p className="mt-3 text-sm text-[var(--text-muted)]">Belum ada foto di galeri.</p>
          </div>
        )}
      </div>
    </div>
  );
}
