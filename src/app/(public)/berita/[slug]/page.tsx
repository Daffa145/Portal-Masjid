import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock,
  HeartHandshake,
  Newspaper,
  User,
} from "lucide-react";
import { resolveLogoWithFallback } from "@/lib/logos/resolve";
import { getAllSiteLogos, getSiteSettings, requirePublicNavActive } from "@/lib/logos/server";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: post }, settings, logos] = await Promise.all([
    supabase
      .from("posts")
      .select("title, excerpt, cover_url, published_at")
      .eq("slug", slug)
      .eq("status", "published")
      .single(),
    getSiteSettings(),
    getAllSiteLogos(),
  ]);

  if (!post) {
    return { title: "Artikel Tidak Ditemukan" };
  }

  const fallbackOg = resolveLogoWithFallback(logos, "og_image", "light")?.public_url;
  const imageUrl = post.cover_url || fallbackOg;
  const description = post.excerpt || settings.tagline;

  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      type: "article",
      publishedTime: post.published_at ?? undefined,
      images: imageUrl ? [{ url: imageUrl, width: 1200, height: 630, alt: post.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requirePublicNavActive("berita");
  const { slug } = await params;
  const supabase = await createClient();

  const [{ data: post }, { data: relatedPosts }] = await Promise.all([
    supabase
      .from("posts")
      .select("title, category, excerpt, content, cover_url, published_at")
      .eq("slug", slug)
      .eq("status", "published")
      .single(),
    supabase
      .from("posts")
      .select("id, title, slug, cover_url, published_at")
      .eq("status", "published")
      .neq("slug", slug)
      .order("published_at", { ascending: false })
      .limit(10),
  ]);

  if (!post) notFound();

  const rawContent = String(post.content ?? "");
  const wordCount = rawContent.trim().split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const paragraphs: string[] = rawContent
    .split(/\n\s*\n/)
    .map((p: string) => p.trim())
    .filter(Boolean);

  return (
    <div className="pb-20">
      {/* Header Artikel */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-12 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14] dark:opacity-[0.07]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23b47b2b' stroke-width='1'%3E%3Cpath d='M30 0l8.7 21.3L60 30l-21.3 8.7L30 60l-8.7-21.3L0 30l21.3-8.7z'/%3E%3Ccircle cx='30' cy='30' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <Link
            href="/berita"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-xs transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Berita &amp; Artikel
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-3.5 py-1 text-xs font-semibold text-[var(--accent-primary-foreground)] shadow-xs">
              <Newspaper className="h-3.5 w-3.5" />
              {post.category === "berita" ? "Berita Pilihan" : "Artikel Pilihan"}
            </span>
            {post.published_at && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                {new Date(post.published_at).toLocaleDateString("id-ID", {
                  dateStyle: "long",
                })}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              {readMinutes} menit baca
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
              <User className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Admin Masjid
            </span>
          </div>

          <h1 className="mt-5 max-w-4xl text-2xl font-bold leading-snug tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {post.title}
          </h1>

          {post.excerpt && (
            <div className="mt-5 max-w-3xl rounded-r-xl border-l-4 border-[var(--accent-gold)] bg-[var(--bg-card)]/70 px-4 py-3 text-sm leading-relaxed text-[var(--text-secondary)] shadow-xs sm:text-base">
              {post.excerpt}
            </div>
          )}
        </div>
      </section>

      {/* Konten Utama + Sidebar */}
      <div className="mx-auto mt-10 grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12">
        <article className="lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-md">
            {post.cover_url && (
              <div className="relative overflow-hidden bg-[var(--bg-secondary)]">
                <img
                  src={post.cover_url}
                  alt={post.title}
                  className="max-h-[460px] w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/25 to-transparent"
                />
              </div>
            )}

            <div
              aria-hidden="true"
              className="h-1 w-full bg-[var(--accent-gold)]"
            />

            <div className="p-6 sm:p-10">
              <div className="space-y-5 text-justify text-base leading-[1.85] text-[var(--text-secondary)] sm:text-[17px]">
                {paragraphs.map((para: string, idx: number) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? "first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-bold first-letter:leading-none first-letter:text-[var(--accent-primary)]"
                        : undefined
                    }
                  >
                    {para}
                  </p>
                ))}
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                  <BookOpen className="h-4 w-4 text-[var(--accent-gold)]" />
                  <span>Diterbitkan oleh Tim Redaksi Masjid</span>
                </div>
                <Link
                  href="/berita"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Lihat Artikel Lainnya</span>
                </Link>
              </div>
            </div>
          </div>
        </article>

        {/* Sidebar Berita Lainnya */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-6 py-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Berita Lainnya
              </h2>
              <Link
                href="/berita"
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                Semua &rarr;
              </Link>
            </div>

            <div className="p-5">
              {relatedPosts && relatedPosts.length > 0 ? (
                <div className="max-h-[280px] space-y-3 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {relatedPosts.map((item) => (
                    <Link
                      key={item.id}
                      href={`/berita/${item.slug}`}
                      className="group flex items-start gap-3.5 rounded-2xl border border-transparent p-2 transition hover:border-[var(--border-subtle)] hover:bg-[var(--bg-secondary)]/70"
                    >
                      <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                        {item.cover_url ? (
                          <img
                            src={item.cover_url}
                            alt={item.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-[var(--text-muted)]">
                            Artikel
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                          {item.title}
                        </h3>
                        {item.published_at && (
                          <p className="mt-1 text-xs text-[var(--text-muted)]">
                            {new Date(item.published_at).toLocaleDateString("id-ID", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  Belum ada artikel lainnya.
                </p>
              )}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
              Dukung Program Dakwah &amp; Sosial Masjid
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              Salurkan infaq dan sedekah terbaik Anda melalui rekening resmi atau QRIS masjid.
            </p>
            <Link
              href="/#donasi"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-primary-foreground)] shadow-xs transition hover:bg-[var(--accent-primary-hover)]"
            >
              <span>Salurkan Donasi</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
