"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const FINANCE_TABS = [
  { label: "Ringkasan", href: "/admin/keuangan" },
  { label: "Transaksi", href: "/admin/keuangan/transaksi" },
  { label: "Akun Kas", href: "/admin/keuangan/akun" },
  { label: "Dana", href: "/admin/keuangan/dana" },
  { label: "Kategori", href: "/admin/keuangan/kategori" },
  { label: "Periode", href: "/admin/keuangan/periode" },
  { label: "Laporan & Ekspor", href: "/admin/keuangan/laporan" },
  { label: "Info Donasi", href: "/admin/keuangan/donasi" },
  { label: "Integritas", href: "/admin/keuangan/integritas" },
];

export function FinanceNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi Modul Keuangan"
      className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3"
    >
      {FINANCE_TABS.map((tab) => {
        const active =
          tab.href === "/admin/keuangan"
            ? pathname === "/admin/keuangan"
            : pathname.startsWith(tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
