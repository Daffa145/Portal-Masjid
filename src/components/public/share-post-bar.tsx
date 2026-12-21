"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";

interface SharePostBarProps {
  title: string;
  slug: string;
  excerpt?: string | null;
  coverUrl?: string | null;
}

export function SharePostBar({ title, slug, excerpt, coverUrl }: SharePostBarProps) {
  const [copied, setCopied] = useState(false);

  function buildShareData() {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/berita/${slug}`;
    const text = `*${title}*${excerpt ? `\n\n${excerpt}` : ""}\n\nBaca selengkapnya:\n${url}`;
    return { url, text };
  }

  async function handleNativeShare() {
    const { url, text } = buildShareData();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        if (coverUrl && typeof navigator.canShare === "function") {
          const res = await fetch(coverUrl).catch(() => null);
          if (res && res.ok) {
            const blob = await res.blob();
            const ext = blob.type.includes("png") ? "png" : "jpg";
            const file = new File([blob], `berita.${ext}`, { type: blob.type || "image/jpeg" });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ title, text, url, files: [file] });
              return;
            }
          }
        }
        await navigator.share({ title, text, url });
        return;
      } catch {
        // User membatalkan atau browser tidak mendukung file share
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  async function handleCopy() {
    const { url } = buildShareData();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Abaikan jika browser memblokir clipboard
    }
  }

  const { text } = buildShareData();

  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/50 px-4 py-3.5 sm:px-5">
      <span className="text-xs font-semibold text-[var(--text-secondary)]">
        Bagikan berita &amp; artikel ini:
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleNativeShare}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)]"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Bagikan</span>
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-300"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              <span>Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Salin Link</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
