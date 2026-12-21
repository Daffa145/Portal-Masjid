"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShieldCheck,
  Settings,
  ExternalLink,
  Wallet,
  PanelTop,
  MessageSquareHeart,
  Users,
  History,
  BookOpen,
  Mic2,
} from "lucide-react";
import { useAdminPath } from "@/components/admin/admin-path-context";
import { SiteLogo } from "@/components/logo/site-logo";
import { SiteLogoRecord } from "@/lib/logos/resolve";
import { PERMISSIONS } from "@/lib/auth/constants";

interface AdminSidebarProps {
  mosqueName: string;
  logos: SiteLogoRecord[];
  permissions: string[];
  className?: string;
  onNavigate?: () => void;
}

interface NavItem {
  label: string;
  subPath: string;
  icon: React.ComponentType<{ className?: string }>;
  requiredPermission?: string | string[];
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    subPath: "",
    icon: LayoutDashboard,
  },
  {
    label: "Pengaturan Situs",
    subPath: "/settings",
    icon: Settings,
    requiredPermission: [
      PERMISSIONS.SETTINGS_MANAGE,
      PERMISSIONS.LOGOS_MANAGE,
      PERMISSIONS.THEME_MANAGE,
      PERMISSIONS.POSTS_CREATE,
      PERMISSIONS.ANNOUNCEMENTS_MANAGE,
      PERMISSIONS.EVENTS_MANAGE,
      PERMISSIONS.GALLERY_MANAGE,
    ],
  },
  {
    label: "Menu Navbar",
    subPath: "/navbar",
    icon: PanelTop,
    requiredPermission: PERMISSIONS.SETTINGS_MANAGE,
  },
  {
    label: "Kritik & Saran",
    subPath: "/feedback",
    icon: MessageSquareHeart,
    requiredPermission: PERMISSIONS.SETTINGS_MANAGE,
  },
  {
    label: "Doa & Dzikir",
    subPath: "/doa",
    icon: BookOpen,
    requiredPermission: PERMISSIONS.DOA_MANAGE,
  },
  {
    label: "Jadwal Imam & Khatib",
    subPath: "/jadwal-jumat",
    icon: Mic2,
    requiredPermission: PERMISSIONS.PRAYER_MANAGE,
  },
  {
    label: "Keuangan",
    subPath: "/keuangan",
    icon: Wallet,
    requiredPermission: PERMISSIONS.FINANCE_VIEW,
  },
  {
    label: "Akun Pengurus",
    subPath: "/users",
    icon: Users,
    requiredPermission: PERMISSIONS.USERS_MANAGE,
  },
  {
    label: "Role & Hak Akses",
    subPath: "/rbac",
    icon: ShieldCheck,
    requiredPermission: PERMISSIONS.RBAC_MANAGE,
  },
  {
    label: "Log Aktivitas",
    subPath: "/logs",
    icon: History,
    requiredPermission: [PERMISSIONS.RBAC_MANAGE, PERMISSIONS.USERS_MANAGE],
  },
];

export function AdminSidebar({
  mosqueName,
  logos,
  permissions,
  className = "",
  onNavigate,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const adminPath = useAdminPath();
  const permSet = new Set(permissions);

  const visibleItems = ADMIN_NAV_ITEMS.filter((item) => {
    if (!item.requiredPermission) return true;
    const reqs = Array.isArray(item.requiredPermission)
      ? item.requiredPermission
      : [item.requiredPermission];
    return reqs.some((perm) => permSet.has(perm));
  });

  return (
    <aside
      className={`flex w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-card)] ${className}`}
    >
      <div className="flex h-16 items-center border-b border-[var(--border-subtle)] px-5">
        <Link href={adminPath()}>
          <SiteLogo
            slot="sidebar_admin"
            logos={logos}
            mosqueName={mosqueName}
            imgClassName="h-8 w-auto object-contain"
          />
        </Link>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Menu Admin">
        {visibleItems.map((item) => {
          const href = adminPath(item.subPath);
          const isActive =
            pathname === href ||
            (item.subPath !== "" &&
              item.subPath !== "/settings" &&
              pathname.startsWith(`${href}/`));
          const Icon = item.icon;

          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[var(--border-subtle)] p-3">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Lihat Website Publik</span>
        </Link>
      </div>
    </aside>
  );
}
