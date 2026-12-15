import { Megaphone } from "lucide-react";

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  ticker_duration?: number | null;
}

export function AnnouncementTicker({ announcements }: { announcements: AnnouncementItem[] }) {
  if (announcements.length === 0) return null;

  const textItems = announcements.map((a) => `${a.title}: ${a.content}`).join("   •   ");
  const duration = announcements[0]?.ticker_duration;
  const hasDuration = typeof duration === "number" && duration > 0;

  return (
    <div className="sticky top-16 z-30 border-b border-[var(--border-subtle)] bg-[#065f46] text-white dark:bg-[#0e2922]">
      <div className="mx-auto flex max-w-8xl items-center gap-4 px-4 py-2.5 sm:px-6">
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-white backdrop-blur-xs">
          <Megaphone className="h-3.5 w-3.5 text-[#f5d08a]" />
          <span>Pengumuman</span>
        </span>

        <div className="relative flex-1 overflow-hidden">
          {hasDuration ? (
            <div
              className="animate-marquee whitespace-nowrap text-xs font-medium text-emerald-50 sm:text-sm"
              style={{ animationDuration: `${duration}s` }}
            >
              <span className="pr-12">{textItems}</span>
              <span className="pr-12" aria-hidden="true">
                {textItems}
              </span>
            </div>
          ) : (
            <div className="truncate text-xs font-medium text-emerald-50 sm:text-sm">
              {textItems}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
