"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Newspaper, Search, X } from "lucide-react";

export interface PublicBeritaItem {
  id: string;
  title: string;
  slug: string;
  category?: string | null;
  excerpt: string | null;
  cover_url: string | null;
  published_at: string | null;
}

const PAGE_SIZE = 7;

export function BeritaListClient({
  posts,
  initialQuery = "",
}: {
  posts: PublicBeritaItem[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [currentPage, setCurrentPage] = useState(1);

  const trimmed = query.trim().toLowerCase();

  const filteredPosts = useMemo(() => {
    if (!trimmed) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(trimmed) ||
        (p.excerpt ?? "").toLowerCase().includes(trimmed)
    );
  }, [posts, trimmed]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedPosts = filteredPosts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const showFeatured = !trimmed && safePage === 1 && pagedPosts.length > 0;
  const featuredPost = showFeatured ? pagedPosts[0] : null;
  const gridPosts = showFeatured ? pagedPosts.slice(1) : pagedPosts;

  function handleSearchChange(val: string) {
    setQuery(val);
    setCurrentPage(1);
  }

  return (
    <div className="pb-16">
      {/* Banner Header */}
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
            <Newspaper className="h-3.5 w-3.5" />
            Kabar &amp; Dakwah
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Berita &amp; Artikel Masjid
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
            Informasi kegiatan, kajian keislaman, laporan program sosial, dan tulisan seputar keumatan.
          </p>
        </div>
      </section>

      <div className="mx-auto mt-10 max-w-6xl space-y-8 px-4 sm:px-6">
        {/* Toolbar Informasi Jumlah & Pencarian Live (mengikuti konsep Galeri) */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-xs">
            <Newspaper className="h-4 w-4 text-[var(--accent-gold)]" />
            <span>{filteredPosts.length} Berita &amp; Artikel</span>
          </div>

          <div className="flex w-full max-w-sm items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 shadow-xs focus-within:border-[var(--accent-primary)]">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari berita atau artikel..."
              aria-label="Cari berita atau artikel"
              className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                aria-label="Hapus pencarian"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
        {trimmed && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 text-sm">
            <span className="text-[var(--text-secondary)]">
              Menampilkan hasil untuk <strong className="text-[var(--text-primary)]">&ldquo;{query.trim()}&rdquo;</strong> ({filteredPosts.length} artikel)
            </span>
            <button
              type="button"
              onClick={() => handleSearchChange("")}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Reset Pencarian
            </button>
          </div>
        )}

        {/* Featured Latest Article */}
        {featuredPost && (
          <Link
            href={`/berita/${featuredPost.slug}`}
            className="group grid overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm transition-all hover:border-[var(--accent-primary)] hover:shadow-md lg:grid-cols-12"
          >
            <div className="relative h-64 overflow-hidden bg-[var(--bg-secondary)] sm:h-80 lg:col-span-7 lg:h-full lg:min-h-[320px]">
              {featuredPost.cover_url ? (
                <img
                  src={featuredPost.cover_url}
                  alt={featuredPost.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm text-[var(--text-muted)]">
                  Tidak ada gambar
                </div>
              )}
              <div className="absolute left-4 top-4 flex items-center gap-2">
                <span className="rounded-full bg-[var(--accent-gold)] px-3 py-1 text-xs font-semibold text-white shadow-xs">
                  Terbaru
                </span>
                <span className="rounded-full bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary-foreground)] shadow-xs">
                  {featuredPost.category === "berita" ? "Berita" : "Artikel"}
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                  <CalendarDays className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  <span>Admin Masjid</span>
                  {featuredPost.published_at && (
                    <span>
                      &bull;{" "}
                      {new Date(featuredPost.published_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  )}
                </div>
                <h2 className="mt-3 text-xl font-bold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)] sm:text-2xl">
                  {featuredPost.title}
                </h2>
                {featuredPost.excerpt && (
                  <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {featuredPost.excerpt}
                  </p>
                )}
              </div>

              <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-primary)]">
                <span>Baca Artikel Selengkapnya</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        )}

        {/* Grid Artikel */}
        {gridPosts.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gridPosts.map((post) => (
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
                      {post.category === "berita" ? "Berita" : "Artikel"}
                    </span>
                  </div>

                  <div className="p-5 pb-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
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
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-1.5 px-5 pb-5 text-xs font-semibold text-[var(--accent-primary)]">
                  <span>Baca Selengkapnya</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        ) : !featuredPost ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 p-12 text-center text-sm text-[var(--text-secondary)]">
            {trimmed
              ? "Tidak ada berita atau artikel yang cocok dengan pencarian Anda."
              : "Belum ada berita atau artikel yang diterbitkan."}
          </div>
        ) : null}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
            <span className="text-[var(--text-muted)]">
              Menampilkan {(safePage - 1) * PAGE_SIZE + 1}&ndash;
              {Math.min(safePage * PAGE_SIZE, filteredPosts.length)} dari {filteredPosts.length} artikel
            </span>
            <nav aria-label="Pagination artikel" className="flex items-center gap-1">
              {safePage > 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentPage(safePage - 1)}
                  aria-label="Halaman sebelumnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              ) : (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50">
                  <ChevronLeft className="h-4 w-4" />
                </span>
              )}

              <span
                aria-current="page"
                className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-2.5 font-medium text-[var(--accent-primary-foreground)]"
              >
                {safePage}
              </span>

              {safePage < totalPages ? (
                <button
                  type="button"
                  onClick={() => setCurrentPage(safePage + 1)}
                  aria-label="Halaman berikutnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50">
                  <ChevronRight className="h-4 w-4" />
                </span>
              )}
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
