"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AutoCarousel } from "@/components/public/auto-carousel";

interface PostItem {
  id: string;
  title: string;
  slug: string;
  category?: string | null;
  excerpt: string | null;
  cover_url: string | null;
  published_at: string | null;
}

export function PostsCarousel({ posts }: { posts: PostItem[] }) {
  const cardWidth =
    posts.length === 1
      ? "w-full"
      : posts.length === 2
        ? "w-[88%] sm:w-[calc(50%-10px)]"
        : "w-[88%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-13.4px)]";

  return (
    <AutoCarousel itemCount={posts.length} label="Berita">
      {posts.map((post) => (
        <Link
          key={post.id}
          href={`/berita/${post.slug}`}
          className={`group flex shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--accent-primary)] hover:shadow-md ${cardWidth}`}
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

          <div className="mt-4 flex items-center gap-1.5 px-5 pb-5 text-xs font-semibold text-[var(--accent-primary)]">
            <span>Baca Selengkapnya</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
      ))}
    </AutoCarousel>
  );
}
