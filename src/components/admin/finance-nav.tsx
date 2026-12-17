"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminPath } from "@/components/admin/admin-path-context";

const FINANCE_TABS = [
  { label: "Ringkasan", subPath: "/keuangan" },
  { label: "Transaksi", subPath: "/keuangan/transaksi" },
  { label: "Akun Kas", subPath: "/keuangan/akun" },
  { label: "Dana", subPath: "/keuangan/dana" },
  { label: "Kategori", subPath: "/keuangan/kategori" },
  { label: "Periode", subPath: "/keuangan/periode" },
  { label: "Laporan & Ekspor", subPath: "/keuangan/laporan" },
  { label: "Info Donasi", subPath: "/keuangan/donasi" },
  { label: "Integritas", subPath: "/keuangan/integritas" },
];

export function FinanceNav() {
  const pathname = usePathname();
  const adminPath = useAdminPath();
  const keuanganRoot = adminPath("/keuangan");

  return (
    <nav
      aria-label="Navigasi Modul Keuangan"
      className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3"
    >
      {FINANCE_TABS.map((tab) => {
        const href = adminPath(tab.subPath);
        const active =
          tab.subPath === "/keuangan"
            ? pathname === keuanganRoot
            : pathname.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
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
