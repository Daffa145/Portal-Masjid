"use client";

import { LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { logoutAction } from "@/app/login/actions";

interface AdminTopbarProps {
  userEmail: string;
}

export function AdminTopbar({ userEmail }: AdminTopbarProps) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-card)] px-6">
      <div className="text-sm font-medium text-[var(--text-secondary)]">
        Portal Pengurus Masjid
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden text-xs text-[var(--text-muted)] sm:inline">{userEmail}</span>
        <ThemeToggle />
        <form action={logoutAction}>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar</span>
          </button>
        </form>
      </div>
    </header>
  );
}
