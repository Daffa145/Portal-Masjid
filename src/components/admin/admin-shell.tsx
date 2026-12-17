"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { AdminPathProvider } from "@/components/admin/admin-path-context";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminTopbar } from "@/components/admin/admin-topbar";
import { SiteLogoRecord } from "@/lib/logos/resolve";

interface AdminShellProps {
  adminSlug: string;
  mosqueName: string;
  logos: SiteLogoRecord[];
  permissions: string[];
  userEmail: string;
  children: React.ReactNode;
}

export function AdminShell({
  adminSlug,
  mosqueName,
  logos,
  permissions,
  userEmail,
  children,
}: AdminShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <AdminPathProvider adminSlug={adminSlug}>
      <div className="flex min-h-screen w-full overflow-x-hidden bg-[var(--bg-secondary)]">
      {/* Sidebar Desktop */}
      <AdminSidebar
        mosqueName={mosqueName}
        logos={logos}
        permissions={permissions}
        className="hidden lg:flex"
      />

      {/* Drawer Sidebar Mobile & Tablet */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-64 max-w-[80vw] flex-col bg-[var(--bg-card)] shadow-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
            >
              <X className="h-4 w-4" />
            </button>
            <AdminSidebar
              mosqueName={mosqueName}
              logos={logos}
              permissions={permissions}
              onNavigate={() => setMobileMenuOpen(false)}
              className="flex h-full w-full border-r-0"
            />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar
          userEmail={userEmail}
          onMenuClick={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 overflow-x-hidden p-4 sm:p-6">{children}</main>
      </div>
    </div>
    </AdminPathProvider>
  );
}
