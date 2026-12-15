import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface AdminPaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  from: number;
  to: number;
  baseHref: string;
  itemLabel: string;
}

export function AdminPagination({
  currentPage,
  totalPages,
  totalCount,
  from,
  to,
  baseHref,
  itemLabel,
}: AdminPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
      <span className="text-[var(--text-muted)]">
        Menampilkan {from + 1}&ndash;{Math.min(to + 1, totalCount)} dari {totalCount} {itemLabel}
      </span>
      <nav aria-label={`Pagination ${itemLabel}`} className="flex items-center gap-1">
        {currentPage > 1 ? (
          <Link
            href={`${baseHref}page=${currentPage - 1}`}
            aria-label="Halaman sebelumnya"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
        ) : (
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50">
            <ChevronLeft className="h-4 w-4" />
          </span>
        )}

        <span
          aria-current="page"
          className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-2.5 font-medium text-[var(--accent-primary-foreground)]"
        >
          {currentPage}
        </span>

        {currentPage < totalPages ? (
          <Link
            href={`${baseHref}page=${currentPage + 1}`}
            aria-label="Halaman berikutnya"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
          >
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50">
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </nav>
    </div>
  );
}
