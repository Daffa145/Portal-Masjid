"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Maximize2, X } from "lucide-react";

interface GalleryItem {
  id: string;
  title: string;
  image_url: string;
  caption: string;
}

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item)}
            className="group overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]/60 hover:shadow-md"
          >
            <div className="relative h-60 w-full overflow-hidden bg-[var(--bg-secondary)]">
              <img
                src={item.image_url}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-4 w-4" />
              </span>
            </div>
            <div className="p-5">
              <h2 className="font-semibold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary)]">
                {item.title}
              </h2>
              {item.caption && (
                <p className="mt-1 line-clamp-2 text-sm text-[var(--text-secondary)]">
                  {item.caption}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>

      {selected &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
            onClick={() => setSelected(null)}
          >
            <div
              className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Tutup pratinjau"
                className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={selected.image_url}
                alt={selected.title}
                className="max-h-[70vh] w-full bg-black object-contain"
              />
              <div className="p-5">
                <h3 className="text-lg font-bold text-[var(--text-primary)]">{selected.title}</h3>
                {selected.caption && (
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">{selected.caption}</p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
