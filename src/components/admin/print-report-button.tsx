"use client";

import { Printer } from "lucide-react";

export function PrintReportButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)]"
    >
      <Printer className="h-3.5 w-3.5" />
      <span>Cetak / PDF</span>
    </button>
  );
}
