"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronDown, Menu, Mic2, Newspaper, Tv, X } from "lucide-react";
import { SiteLogo } from "@/components/logo/site-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SiteLogoRecord } from "@/lib/logos/resolve";

interface NavItem {
  key?: string;
  label: string;
  href: string;
}

interface PublicHeaderProps {
  mosqueName: string;
  logos: SiteLogoRecord[];
  navItems: NavItem[];
}

const INFO_SUBMENU_META: Record<
  string,
  { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }
> = {
  "/kegiatan": {
    title: "Kegiatan & Kajian",
    subtitle: "Jadwal kajian dan agenda masjid",
    icon: CalendarDays,
  },
  "/berita": {
    title: "Berita & Artikel",
    subtitle: "Kabar terkini dan tulisan keumatan",
    icon: Newspaper,
  },
  "/jadwal-jumat": {
    title: "Jadwal Imam & Khatib",
    subtitle: "Petugas Sholat Jumat & tema khutbah",
    icon: Mic2,
  },
};

export function PublicHeader({ mosqueName, logos, navItems }: PublicHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [mobileInfoOpen, setMobileInfoOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const isInfoItem = (item: NavItem) =>
    item.key === "kegiatan" ||
    item.key === "berita" ||
    item.key === "jadwal_jumat" ||
    item.href === "/kegiatan" ||
    item.href === "/berita" ||
    item.href === "/jadwal-jumat";

  const { renderedNav, infoChildren } = useMemo(() => {
    const children = navItems.filter(isInfoItem);
    const list: Array<
      | { kind: "link"; item: NavItem }
      | { kind: "info-dropdown" }
    > = [];
    let infoInserted = false;

    for (const item of navItems) {
      if (isInfoItem(item)) {
        if (!infoInserted && children.length > 0) {
          list.push({ kind: "info-dropdown" });
          infoInserted = true;
        }
      } else {
        list.push({ kind: "link", item });
      }
    }

    return { renderedNav: list, infoChildren: children };
  }, [navItems]);

  useEffect(() => {
    setInfoOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setInfoOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setInfoOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const isActiveLink = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/#")) return false;
    return pathname.startsWith(href);
  };

  const isInfoActive = infoChildren.some((c) => isActiveLink(c.href));

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="hidden sm:inline-flex">
          <SiteLogo slot="header" logos={logos} mosqueName={mosqueName} />
        </Link>
        <Link href="/" className="inline-flex sm:hidden">
          <SiteLogo
            slot="header_mobile"
            logos={logos}
            mosqueName={mosqueName}
            imgClassName="h-8 w-auto object-contain"
          />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Navigasi utama">
          {renderedNav.map((entry) => {
            if (entry.kind === "info-dropdown") {
              return (
                <div key="info-dropdown" ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setInfoOpen((prev) => !prev)}
                    aria-expanded={infoOpen}
                    aria-haspopup="menu"
                    className={`inline-flex items-center gap-1 text-sm transition-colors ${
                      isInfoActive || infoOpen
                        ? "font-semibold text-[var(--accent-primary)]"
                        : "font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                    }`}
                  >
                    <span>Informasi</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        infoOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {infoOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-full mt-3 w-72 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 shadow-xl"
                    >
                      <div className="space-y-1">
                        {infoChildren.map((child) => {
                          const meta = INFO_SUBMENU_META[child.href];
                          const Icon = meta?.icon ?? Newspaper;
                          const active = isActiveLink(child.href);
                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              role="menuitem"
                              onClick={() => setInfoOpen(false)}
                              className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                                active
                                  ? "bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"
                                  : "text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                              }`}
                            >
                              <span
                                className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                                  active
                                    ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                                    : "bg-[var(--bg-secondary)] text-[var(--accent-gold)]"
                                }`}
                              >
                                <Icon className="h-4 w-4" />
                              </span>
                              <div>
                                <div className="text-sm font-semibold">
                                  {meta?.title ?? child.label}
                                </div>
                                {meta?.subtitle && (
                                  <div className="text-xs text-[var(--text-muted)]">
                                    {meta.subtitle}
                                  </div>
                                )}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            const { item } = entry;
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
          <Link
            href="/tv"
            target="_blank"
            title="Mode Layar TV Masjid"
            aria-label="Mode Layar TV Masjid"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-gold)] hover:text-[var(--accent-gold)]"
          >
            <Tv className="h-4 w-4" />
            <span className="hidden lg:inline">Layar TV</span>
          </Link>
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

      {/* Mobile Nav */}
      {mobileOpen && (
        <nav
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3 md:hidden"
          aria-label="Navigasi mobile"
        >
          <ul className="space-y-1">
            {renderedNav.map((entry) => {
              if (entry.kind === "info-dropdown") {
                return (
                  <li key="mobile-info-dropdown">
                    <button
                      type="button"
                      onClick={() => setMobileInfoOpen((prev) => !prev)}
                      aria-expanded={mobileInfoOpen}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                        isInfoActive
                          ? "bg-[var(--bg-secondary)] font-semibold text-[var(--accent-primary)]"
                          : "font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <span>Informasi</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          mobileInfoOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {mobileInfoOpen && (
                      <ul className="mt-1 space-y-1 border-l-2 border-[var(--border-subtle)] pl-3 ml-3">
                        {infoChildren.map((child) => {
                          const meta = INFO_SUBMENU_META[child.href];
                          const active = isActiveLink(child.href);
                          return (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                onClick={() => setMobileOpen(false)}
                                className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
                                  active
                                    ? "bg-[var(--bg-secondary)] font-semibold text-[var(--accent-primary)]"
                                    : "font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
                                }`}
                              >
                                {meta?.title ?? child.label}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              }

              const { item } = entry;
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
