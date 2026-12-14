"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { SiteLogo } from "@/components/logo/site-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SiteLogoRecord } from "@/lib/logos/resolve";

interface PublicHeaderProps {
  mosqueName: string;
  logos: SiteLogoRecord[];
}

const NAV_ITEMS = [
  { label: "Beranda", href: "/" },
  { label: "Jadwal Sholat", href: "/#jadwal-sholat" },
  { label: "Kegiatan", href: "/#kegiatan" },
  { label: "Berita", href: "/#berita" },
  { label: "Info Donasi", href: "/#donasi" },
  { label: "Kontak", href: "/#kontak" },
];

export function PublicHeader({ mosqueName, logos }: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="hidden sm:inline-flex">
          <SiteLogo slot="header" logos={logos} mosqueName={mosqueName} />
        </Link>
        <Link href="/" className="inline-flex sm:hidden">
          <SiteLogo slot="header_mobile" logos={logos} mosqueName={mosqueName} imgClassName="h-8 w-auto object-contain" />
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Buka menu navigasi"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 md:hidden"
          aria-label="Navigasi mobile"
        >
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
