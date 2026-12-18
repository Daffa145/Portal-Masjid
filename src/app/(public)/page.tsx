import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock,
  Images,
  MapPin,
  Megaphone,
  Newspaper,
  Users,
} from "lucide-react";
import { AnnouncementsCarousel } from "@/components/public/announcements-carousel";
import { AnnouncementTicker } from "@/components/public/announcement-ticker";
import { DoaLandingTable } from "@/components/public/doa-landing-table";
import type { DoaDzikirItem } from "@/components/public/doa-dzikir-client";
import { DonationSection } from "@/components/public/donation-section";
import { EventsCarousel } from "@/components/public/events-carousel";
import { FeedbackSection } from "@/components/public/feedback-section";
import { PostsCarousel } from "@/components/public/posts-carousel";
import { PrayerTimesSection } from "@/components/public/prayer-times-section";
import { ScrollReveal } from "@/components/public/scroll-reveal";
import { WelcomeModal } from "@/components/public/welcome-modal";
import { ZakatCalculator } from "@/components/public/zakat-calculator";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";
import { getPrayerSchedule } from "@/lib/prayer/schedule";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const [settings, logos] = await Promise.all([getSiteSettings(), getAllSiteLogos()]);
  const heroBgUrl = logos.find((l) => l.slot_key === "hero_bg")?.public_url;
  const supabase = await createClient();

  const [
    announcementsRes,
    eventsRes,
    postsRes,
    donationAccountsRes,
    donationQrisRes,
    prayerSchedule,
    welcomePostRes,
    feedbacksRes,
    doaRes,
  ] = await Promise.all([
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
      .select("id, title, slug, category, excerpt, cover_url, published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(6),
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
    getPrayerSchedule(settings.latitude, settings.longitude),
    supabase
      .from("posts")
      .select("id, title, slug, category, excerpt, content, cover_url, published_at")
      .eq("status", "published")
      .eq("is_welcome_modal", true)
      .order("published_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    settings.feedback_enabled
      ? supabase
          .from("feedbacks")
          .select("id, name, message, created_at")
          .order("created_at", { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [] }),
    supabase
      .from("doa_dzikir")
      .select("id, type, category, title, arabic, latin, translation, source, repeat_count")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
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
      <WelcomeModal post={welcomePostRes.data ?? null} />
      <AnnouncementTicker announcements={announcements} />
      {/* Hero Section: Adaptif Light / Dark & Background Image */}
      <section
        className={`relative border-b border-[var(--border-subtle)] ${
          heroBgUrl
            ? "bg-neutral-900 text-white"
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
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-neutral-950/60 via-neutral-900/45 to-neutral-950/75 dark:from-[#0b1412]/80 dark:via-[#0b1412]/70 dark:to-[#0b1412]/90"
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
        <div className="flex flex-nowrap gap-3 overflow-x-auto pb-1 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:pb-0">
          <Link
            href="/profil"
            className="group flex min-w-[205px] shrink-0 snap-start items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/60 hover:shadow-md lg:min-w-0"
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
            className="group flex min-w-[205px] shrink-0 snap-start items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/60 hover:shadow-md lg:min-w-0"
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
            className="group flex min-w-[205px] shrink-0 snap-start items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/60 hover:shadow-md lg:min-w-0"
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
            href="/kontak"
            className="group flex min-w-[205px] shrink-0 snap-start items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/60 hover:shadow-md lg:min-w-0"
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

      <ScrollReveal>
        <PrayerTimesSection schedule={prayerSchedule} mosqueName={settings.mosque_name} />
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

            <AnnouncementsCarousel announcements={announcements} />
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
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-3">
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
            <Link
              href="/berita"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {posts.length > 0 ? (
            <PostsCarousel posts={posts} />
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

        <ScrollReveal delayMs={80}>
          <ZakatCalculator />
        </ScrollReveal>

        {settings.feedback_enabled && (
          <ScrollReveal delayMs={80}>
            <FeedbackSection initialItems={feedbacksRes.data ?? []} />
          </ScrollReveal>
        )}

        {/* Daftar Urutan Doa & Dzikir */}
        <ScrollReveal delayMs={80}>
          <section id="doa-harian" className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                    Doa &amp; Dzikir Harian
                  </h2>
                  <p className="text-sm text-[var(--text-muted)]">
                    Panduan bacaan doa sehari-hari dan dzikir pilihan
                  </p>
                </div>
              </div>
              <Link
                href="/doa"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
              >
                <span>Lihat Semua</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {(doaRes.data ?? []).length > 0 ? (
              <DoaLandingTable items={(doaRes.data ?? []) as DoaDzikirItem[]} />
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-10 text-center text-sm text-[var(--text-muted)]">
                Belum ada data doa atau dzikir yang diterbitkan.
              </div>
            )}
          </section>
        </ScrollReveal>
      </div>
    </div>
  );
}
