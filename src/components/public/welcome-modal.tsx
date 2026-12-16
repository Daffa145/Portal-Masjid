"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, CalendarDays, Sparkles, X } from "lucide-react";

export interface WelcomeModalPost {
  id: string;
  title: string;
  slug: string;
  category?: string | null;
  excerpt: string | null;
  content: string;
  cover_url: string | null;
  published_at: string | null;
}

export function WelcomeModal({ post }: { post: WelcomeModalPost | null }) {
  const [mounted, setMounted] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);
  const shownForIdRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const postId = post?.id ?? null;

  useEffect(() => {
    if (!mounted || !postId) return;
    if (shownForIdRef.current === postId) return;
    shownForIdRef.current = postId;

    setRendered(true);
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setVisible(true);
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [mounted, postId]);

  function handleClose() {
    if (!post) return;
    setVisible(false);
    setTimeout(() => {
      setRendered(false);
    }, 280);
  }

  useEffect(() => {
    if (!rendered) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!mounted || !rendered || !post) {
    return null;
  }

  const summary =
    post.excerpt?.trim() ||
    (post.content.length > 180 ? `${post.content.slice(0, 180).trim()}...` : post.content);
  const categoryLabel = post.category === "berita" ? "Berita" : "Artikel";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={post.title}
      onClick={handleClose}
      className={`fixed inset-0 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm transition-all duration-300 ease-out ${
        visible ? "bg-black/70 opacity-100" : "bg-black/0 opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl transition-all duration-300 ease-out ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-4 scale-95 opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup informasi"
          className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs transition hover:bg-black/80"
        >
          <X className="h-4 w-4" />
        </button>

        {post.cover_url && (
          <div className="relative h-56 w-full overflow-hidden bg-[var(--bg-secondary)] sm:h-64">
            <img
              src={post.cover_url}
              alt={post.title}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
            />
            <div className="absolute bottom-3 left-4 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-gold)] px-3 py-1 text-[11px] font-semibold text-white shadow-xs">
                <Sparkles className="h-3 w-3" />
                Informasi Utama
              </span>
              <span className="rounded-full bg-[var(--accent-primary)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-primary-foreground)] shadow-xs">
                {categoryLabel}
              </span>
            </div>
          </div>
        )}

        <div aria-hidden="true" className="h-1 w-full bg-[var(--accent-gold)]" />

        <div className="p-6 sm:p-7">
          {!post.cover_url && (
            <div className="mb-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-gold)] px-3 py-1 text-[11px] font-semibold text-white">
                <Sparkles className="h-3 w-3" />
                Informasi Utama
              </span>
              <span className="rounded-full bg-[var(--accent-primary)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-primary-foreground)]">
                {categoryLabel}
              </span>
            </div>
          )}

          {post.published_at && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <CalendarDays className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              <span>
                {new Date(post.published_at).toLocaleDateString("id-ID", {
                  dateStyle: "long",
                })}
              </span>
            </div>
          )}

          <h2 className="mt-2 text-xl font-bold leading-snug text-[var(--text-primary)]">
            {post.title}
          </h2>

          {summary && (
            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {summary}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)]"
            >
              Tutup
            </button>
            <Link
              href={`/berita/${post.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] shadow-xs transition hover:bg-[var(--accent-primary-hover)]"
            >
              <span>Baca Selengkapnya</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
