import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Images,
  Mail,
  MapPin,
  Megaphone,
  Newspaper,
  Phone,
  Users,
} from "lucide-react";
import { AnnouncementTicker } from "@/components/public/announcement-ticker";
import { DonationSection } from "@/components/public/donation-section";
import { EventsCarousel } from "@/components/public/events-carousel";
import { ScrollReveal } from "@/components/public/scroll-reveal";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const [settings, logos] = await Promise.all([getSiteSettings(), getAllSiteLogos()]);
  const heroBgUrl = logos.find((l) => l.slot_key === "hero_bg")?.public_url;
  const supabase = await createClient();

  const [announcementsRes, eventsRes, postsRes, donationAccountsRes, donationQrisRes] = await Promise.all([
    supabase
      .from("announcements")
      .select("id, title, content, ticker_duration, starts_at, ends_at, created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("events")
      .select("id, title, location, starts_at, description, image_url")
      .eq("is_published", true)
      .order("starts_at", { ascending: true })
      .limit(6),
    supabase
      .from("posts")
      .select("id, title, slug, excerpt, cover_url, published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(3),
    supabase
      .from("donation_accounts")
      .select("id, bank_name, account_number, account_holder, note")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("donation_qris")
      .select("id, title, image_url, note")
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
  ]);

  const todayJakarta = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const announcements = (announcementsRes.data ?? [])
    .filter((a) => {
      if (a.starts_at && todayJakarta < a.starts_at) return false;
      if (a.ends_at && todayJakarta > a.ends_at) return false;
      return true;
    })
    .slice(0, 3);
  const events = eventsRes.data ?? [];
  const posts = postsRes.data ?? [];

  const announcementGridCols =
    announcements.length === 1
      ? "grid-cols-1"
      : announcements.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 md:grid-cols-3";

  return (
    <div className="relative overflow-x-clip">
      <AnnouncementTicker announcements={announcements} />
      {/* Hero Section: Adaptif Light / Dark & Background Image */}
      <section
        className={`relative border-b border-[var(--border-subtle)] ${
          heroBgUrl
            ? "bg-[#064e3b] text-white"
            : "bg-[var(--bg-secondary)] text-[var(--text-primary)] dark:bg-gradient-to-b dark:from-[#0b1f1a] dark:via-[#0e2922] dark:to-[#0b1412] dark:text-white"
        }`}
      >
        {heroBgUrl && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${heroBgUrl})` }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#064e3b]/80 via-[#065f46]/75 to-[#044e3a]/90 dark:from-[#0b1412]/80 dark:via-[#0b1412]/75 dark:to-[#0b1412]/90"
            />
          </>
        )}
        {/* Subtle Islamic Geometric Pattern Overlay */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            heroBgUrl ? "opacity-[0.07]" : "opacity-[0.14] dark:opacity-[0.07]"
          }`}
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23b47b2b' stroke-width='1'%3E%3Cpath d='M30 0l8.7 21.3L60 30l-21.3 8.7L30 60l-8.7-21.3L0 30l21.3-8.7z'/%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />

        <div className="relative mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-widest ${
              heroBgUrl
                ? "border-[#e0a94f]/40 bg-[#e0a94f]/15 text-[#f5d08a]"
                : "border-[var(--accent-gold)]/30 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]"
            }`}
          >
            Portal Resmi Masjid
          </span>

          <h1
            className={`mt-6 text-4xl font-bold tracking-tight sm:text-6xl ${
              heroBgUrl ? "text-white" : "text-[var(--text-primary)] dark:text-white"
            }`}
          >
            {settings.mosque_name}
          </h1>

          <p
            className={`mx-auto mt-5 max-w-2xl text-base leading-relaxed sm:text-lg ${
              heroBgUrl ? "text-emerald-50/90" : "text-[var(--text-secondary)] dark:text-emerald-50/90"
            }`}
          >
            {settings.tagline}
          </p>

          {settings.address && (
            <div
              className={`mt-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs backdrop-blur-xs ${
                heroBgUrl
                  ? "bg-black/25 text-emerald-100"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] dark:border-transparent dark:bg-black/25 dark:text-emerald-100"
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              <span>{settings.address}</span>
            </div>
          )}

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/profil"
              className="inline-flex items-center gap-2 rounded-full bg-[#e0a94f] px-6 py-3 text-sm font-semibold text-[#14221c] shadow-md transition-all hover:bg-[#eab967]"
            >
              <span>Profil &amp; Pengurus</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/#kegiatan"
              className={`inline-flex items-center gap-2 rounded-full border px-6 py-3 text-sm font-semibold transition-colors ${
                heroBgUrl
                  ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
                  : "border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] dark:border-white/25 dark:bg-white/10 dark:text-white"
              }`}
            >
              <span>Agenda &amp; Kajian</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Navigation Cards */}
      <ScrollReveal className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Link
            href="/profil"
            className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/60 hover:shadow-md"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">Profil Masjid</div>
              <div className="text-xs text-[var(--text-muted)]">Sejarah &amp; Takmir</div>
            </div>
          </Link>

          <Link
            href="/#kegiatan"
            className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/60 hover:shadow-md"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">Jadwal Kajian</div>
              <div className="text-xs text-[var(--text-muted)]">Agenda Jamaah</div>
            </div>
          </Link>

          <Link
            href="/galeri"
            className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/60 hover:shadow-md"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
              <Images className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">Galeri Foto</div>
              <div className="text-xs text-[var(--text-muted)]">Dokumentasi</div>
            </div>
          </Link>

          <Link
            href="/#kontak"
            className="group flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/60 hover:shadow-md"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
              <MapPin className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">Lokasi &amp; Kontak</div>
              <div className="text-xs text-[var(--text-muted)]">Hubungi Takmir</div>
            </div>
          </Link>
        </div>
      </ScrollReveal>

      <div className="mx-auto max-w-6xl space-y-20 px-4 py-16 sm:px-6 sm:py-20">
        {/* Pengumuman Jamaah */}
        {announcements.length > 0 && (
          <ScrollReveal>
          <section className="space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                  <Megaphone className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                    Pengumuman Jamaah
                  </h2>
                  <p className="text-sm text-[var(--text-muted)]">
                    Informasi penting dan maklumat terbaru masjid
                  </p>
                </div>
              </div>
            </div>

            <div className={`grid gap-5 ${announcementGridCols}`}>
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xs transition-all hover:border-[var(--accent-gold)]/50 hover:shadow-sm"
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1 bg-[var(--accent-gold)]"
                  />
                  <div className="text-xs font-medium text-[var(--ttaext-muted)]">
                    {new Date(a.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-[var(--text-primary)]">
                    {a.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {a.content}
                  </p>
                </div>
              ))}
            </div>
          </section>
          </ScrollReveal>
        )}

        {/* Kegiatan & Kajian */}
        <ScrollReveal delayMs={80}>
        <section id="kegiatan" className="space-y-6">
          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                Kegiatan &amp; Kajian
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Agenda dakwah, majelis ilmu, dan kegiatan sosial
              </p>
            </div>
          </div>

          {events.length > 0 ? (
            <EventsCarousel events={events} />
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-10 text-center text-sm text-[var(--text-muted)]">
              Belum ada agenda kegiatan terdekat.
            </div>
          )}
        </section>
        </ScrollReveal>

        {/* Berita & Artikel */}
        <ScrollReveal delayMs={80}>
        <section id="berita" className="space-y-6">
          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
              <Newspaper className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                Berita &amp; Artikel
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Kabar terkini dan tulisan seputar keumatan
              </p>
            </div>
          </div>

          {posts.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-3">
              {posts.map((post) => (
                <Link
                  key={post.id}
                  href={`/berita/${post.slug}`}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--accent-primary)] hover:shadow-md"
                >
                  <div>
                    <div className="relative h-48 w-full overflow-hidden bg-[var(--bg-secondary)]">
                      {post.cover_url ? (
                        <img
                          src={post.cover_url}
                          alt={post.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-[var(--text-muted)]">
                          Tidak ada gambar
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary-foreground)] shadow-xs">
                        Artikel
                      </span>
                    </div>

                    <div className="p-5 pb-0">
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                        <span>Admin Masjid</span>
                        {post.published_at && (
                          <span>
                            &bull;{" "}
                            {new Date(post.published_at).toLocaleDateString("id-ID", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2.5 line-clamp-2 text-base font-bold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                        {post.title}
                      </h3>
                      {post.excerpt && (
                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {post.excerpt}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1.5 px-5 pb-5 text-xs font-semibold text-[var(--accent-primary)]">
                    <span>Baca Selengkapnya</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-10 text-center text-sm text-[var(--text-muted)]">
              Belum ada berita yang diterbitkan.
            </div>
          )}
        </section>
        </ScrollReveal>

        <ScrollReveal delayMs={80}>
          <DonationSection
            accounts={donationAccountsRes.data ?? []}
            qris={donationQrisRes.data ?? []}
          />
        </ScrollReveal>

        {/* Kontak & Lokasi */}
        <ScrollReveal delayMs={80}>
        <section
          id="kontak"
          className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 shadow-xs sm:p-10"
        >
          <div className="grid gap-8 md:grid-cols-2 md:items-center">
            <div className="space-y-3">
              <span className="inline-block rounded-full bg-[var(--accent-gold-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
                Hubungi Kami
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                Sekretariat {settings.mosque_name}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Silakan hubungi pengurus masjid untuk informasi kegiatan, layanan umat, atau
                keperluan jamaah lainnya.
              </p>
            </div>

            <div className="relative space-y-3 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-5 text-sm">
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1 bg-[var(--accent-gold)]"
              />
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <span className="text-[var(--text-primary)]">{settings.address}</span>
              </div>
              {settings.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                  <span className="text-[var(--text-secondary)]">{settings.phone}</span>
                </div>
              )}
              {settings.whatsapp && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                  <span className="text-[var(--text-secondary)]">
                    WhatsApp: {settings.whatsapp}
                  </span>
                </div>
              )}
              {settings.email && (
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                  <span className="text-[var(--text-secondary)]">{settings.email}</span>
                </div>
              )}
            </div>
          </div>
        </section>
        </ScrollReveal>
      </div>
    </div>
  );
}
