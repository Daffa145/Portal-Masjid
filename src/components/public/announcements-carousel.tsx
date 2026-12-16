"use client";

import { AutoCarousel } from "@/components/public/auto-carousel";

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  created_at: string;
}

export function AnnouncementsCarousel({
  announcements,
}: {
  announcements: AnnouncementItem[];
}) {
  const cardWidth =
    announcements.length === 1
      ? "w-full"
      : announcements.length === 2
        ? "w-[88%] sm:w-[calc(50%-10px)]"
        : "w-[88%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-13.4px)]";

  return (
    <AutoCarousel itemCount={announcements.length} label="Pengumuman">
      {announcements.map((a) => (
        <div
          key={a.id}
          className={`relative shrink-0 snap-start overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xs transition-all hover:border-[var(--accent-gold)]/50 hover:shadow-sm ${cardWidth}`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1 bg-[var(--accent-gold)]"
          />
          <div className="text-xs font-medium text-[var(--text-muted)]">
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
    </AutoCarousel>
  );
}
