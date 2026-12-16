"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface AutoCarouselProps {
  itemCount: number;
  label: string;
  autoPlayMs?: number;
  children: React.ReactNode;
}

export function AutoCarousel({
  itemCount,
  label,
  autoPlayMs = 4500,
  children,
}: AutoCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  const scrollByAmount = useCallback((direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const items = Array.from(el.children) as HTMLElement[];
    if (items.length <= 1) return;

    const currentScroll = el.scrollLeft;
    // Find the index of the card currently closest to the left edge
    let currentIndex = 0;
    let minDiff = Infinity;
    for (let i = 0; i < items.length; i++) {
      const diff = Math.abs(items[i].offsetLeft - currentScroll);
      if (diff < minDiff) {
        minDiff = diff;
        currentIndex = i;
      }
    }

    const nextIndex =
      direction === "right"
        ? (currentIndex + 1) % items.length
        : (currentIndex - 1 + items.length) % items.length;

    el.scrollTo({
      left: items[nextIndex].offsetLeft,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    if (itemCount <= 1 || paused) return;
    const timer = setInterval(() => {
      scrollByAmount("right");
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [itemCount, paused, autoPlayMs, scrollByAmount]);

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      {itemCount > 1 && (
        <>
          <button
            type="button"
            onClick={() => scrollByAmount("left")}
            aria-label={`${label} sebelumnya`}
            className="absolute -left-2 top-1/2 z-20 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[var(--accent-gold)] text-white shadow-lg transition hover:scale-105 hover:opacity-90 dark:text-[#14221c] sm:-left-4 sm:h-10 sm:w-10"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount("right")}
            aria-label={`${label} berikutnya`}
            className="absolute -right-2 top-1/2 z-20 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[var(--accent-gold)] text-white shadow-lg transition hover:scale-105 hover:opacity-90 dark:text-[#14221c] sm:-right-4 sm:h-10 sm:w-10"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      <div
        ref={scrollRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </div>
  );
}
