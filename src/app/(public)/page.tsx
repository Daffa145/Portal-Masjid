import { getSiteSettings } from "@/lib/logos/server";

export default async function HomePage() {
  const settings = await getSiteSettings();

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <section className="mx-auto max-w-3xl space-y-5 text-center">
        <span className="inline-block rounded-full bg-[var(--accent-gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
          Portal Resmi Masjid
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
          {settings.mosque_name}
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
          {settings.tagline}
        </p>
      </section>

      <section className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div
          id="jadwal-sholat"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
        >
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Jadwal Sholat</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            Jadwal sholat harian otomatis sesuai koordinat masjid akan tersedia pada Tahap 4.
          </p>
        </div>

        <div
          id="kegiatan"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
        >
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            Kegiatan &amp; Kajian
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            Informasi kajian rutin, berita, dan pengumuman jamaah akan hadir pada Tahap 3.
          </p>
        </div>

        <div
          id="donasi"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
        >
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Info Donasi</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            Informasi rekening resmi dan QRIS masjid akan tersedia pada Tahap 5.
          </p>
        </div>
      </section>
    </div>
  );
}
