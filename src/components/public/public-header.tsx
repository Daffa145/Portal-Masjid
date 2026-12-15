"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { SiteLogo } from "@/components/logo/site-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SiteLogoRecord } from "@/lib/logos/resolve";

interface PublicHeaderProps {
  mosqueName: string;
  logos: SiteLogoRecord[];
  navItems: Array<{ label: string; href: string }>;
}

export function PublicHeader({ mosqueName, logos, navItems }: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const isActiveLink = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname.startsWith(href);
  };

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
          {navItems.map((item) => {
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm transition-colors ${
                  active
                    ? "font-semibold text-[var(--accent-primary)]"
                    : "font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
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
            {navItems.map((item) => {
              const active = isActiveLink(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-[var(--bg-secondary)] font-semibold text-[var(--accent-primary)]"
                        : "font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
