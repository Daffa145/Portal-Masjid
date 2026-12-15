"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";

interface EventItem {
  id: string;
  title: string;
  location: string;
  starts_at: string;
  description: string;
  image_url?: string | null;
}

export function EventsCarousel({ events }: { events: EventItem[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(300, el.clientWidth / 3);

    if (direction === "right") {
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step, behavior: "smooth" });
      }
    } else {
      if (el.scrollLeft <= 8) {
        el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
      } else {
        el.scrollBy({ left: -step, behavior: "smooth" });
      }
    }
  };

  return (
    <div className="relative">
      {events.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => scrollByAmount("left")}
            aria-label="Kegiatan sebelumnya"
            className="absolute -left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-md transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] sm:inline-flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount("right")}
            aria-label="Kegiatan berikutnya"
            className="absolute -right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-md transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] sm:inline-flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      <div
        ref={scrollRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {events.map((ev) => (
          <div
            key={ev.id}
            className={`group relative flex h-80 shrink-0 snap-start flex-col justify-end overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#064e3b] text-white shadow-sm transition-all hover:shadow-lg ${
              events.length === 1
                ? "w-full"
                : events.length === 2
                  ? "w-[85%] sm:w-[calc(50%-10px)]"
                  : "w-[85%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-13.4px)]"
            }`}
          >
            {ev.image_url ? (
              <img
                src={ev.image_url}
                alt={ev.title}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#042f24]"
              />
            )}

            {/* Gradient Overlay agar teks selalu jelas */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15"
            />

            <div className="relative z-10 space-y-2 p-5">
              <span className="inline-block rounded-lg bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary-foreground)] shadow-xs">
                {new Date(ev.starts_at).toLocaleDateString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>

              <h3 className="line-clamp-2 text-base font-bold leading-snug text-white sm:text-lg">
                {ev.title}
              </h3>

              {ev.description && (
                <p className="line-clamp-2 text-xs leading-relaxed text-white/85">
                  {ev.description}
                </p>
              )}

              <div className="flex items-center gap-1.5 pt-1 text-xs text-emerald-100/90">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f5d08a]" />
                <span className="truncate">{ev.location || "Masjid"}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
