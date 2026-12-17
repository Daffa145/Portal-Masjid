import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { FeedbackSection } from "@/components/public/feedback-section";
import { LocationMap } from "@/components/public/location-map";
import { getSiteSettings, requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Kontak & Sekretariat",
  description: "Informasi kontak resmi, lokasi peta, serta kritik dan saran jamaah masjid.",
};

export default async function KontakPage() {
  await requirePublicNavActive("kontak");

  const supabase = await createClient();
  const [settings, feedbacksRes] = await Promise.all([
    getSiteSettings(),
    supabase
      .from("feedbacks")
      .select("id, name, message, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const waDigits = (settings.whatsapp ?? "").replace(/\D/g, "");
  const waNumber = waDigits.startsWith("0") ? `62${waDigits.slice(1)}` : waDigits;

  return (
    <div className="pb-16">
      {/* Banner Header (konsisten dengan Berita & Galeri) */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-12 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14] dark:opacity-[0.07]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23b47b2b' stroke-width='1'%3E%3Cpath d='M30 0l8.7 21.3L60 30l-21.3 8.7L30 60l-8.7-21.3L0 30l21.3-8.7z'/%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
            <Phone className="h-3.5 w-3.5" />
            Hubungi Kami
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Sekretariat {settings.mosque_name}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
            Silakan hubungi pengurus masjid untuk informasi kegiatan, layanan umat, atau sampaikan kritik dan saran Anda.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-6xl space-y-12 px-4 sm:px-6">
        {/* Card Kontak & Peta Lokasi */}
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm">
          <div className="grid divide-y divide-[var(--border-subtle)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            {/* Informasi Kontak */}
            <div className="flex flex-col justify-between space-y-6 p-6 sm:p-8 lg:col-span-5">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Informasi Kontak Resmi
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Pengurus siap melayani keperluan ibadah dan informasi jamaah.
                </p>

                <div className="mt-6 space-y-3.5">
                  <div className="flex items-start gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Alamat Masjid
                      </div>
                      <p className="mt-0.5 text-sm leading-relaxed text-[var(--text-primary)]">
                        {settings.address}
                      </p>
                    </div>
                  </div>

                  {settings.phone && (
                    <a
                      href={`tel:${settings.phone.replace(/\s+/g, "")}`}
                      className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 transition hover:border-[var(--accent-primary)]"
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                        <Phone className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Telepon Sekretariat
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                          {settings.phone}
                        </p>
                      </div>
                    </a>
                  )}

                  {settings.whatsapp && (
                    <a
                      href={`https://wa.me/${waNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 transition hover:border-[var(--accent-primary)]"
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                        <MessageCircle className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          WhatsApp Resmi
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                          {settings.whatsapp}
                        </p>
                      </div>
                    </a>
                  )}

                  {settings.email && (
                    <a
                      href={`mailto:${settings.email}`}
                      className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 transition hover:border-[var(--accent-primary)]"
                    >
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                        <Mail className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Email Resmi
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                          {settings.email}
                        </p>
                      </div>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Peta Lokasi */}
            <div className="flex flex-col p-6 sm:p-8 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    Lokasi di Peta
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Petunjuk arah menuju {settings.mosque_name}
                  </p>
                </div>
              </div>

              {settings.latitude !== null && settings.longitude !== null ? (
                <div className="min-h-[320px] flex-1 overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                  <LocationMap
                    latitude={settings.latitude}
                    longitude={settings.longitude}
                    mosqueName={settings.mosque_name}
                    fillHeight
                  />
                </div>
              ) : (
                <div className="flex min-h-[320px] flex-1 items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-8 text-center text-sm text-[var(--text-muted)]">
                  Koordinat lokasi peta belum diatur di Pengaturan Situs.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Kritik & Saran Jamaah */}
        {settings.feedback_enabled && (
          <FeedbackSection initialItems={feedbacksRes.data ?? []} />
        )}
      </div>
    </div>
  );
}
