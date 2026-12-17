import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getUserPermissions } from "@/lib/auth/permissions";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";
import { loginPath, resolvePathConfig } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Portal Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(loginPath());
  }

  const pathCfg = resolvePathConfig();
  const [permissions, settings, logos] = await Promise.all([
    getUserPermissions(user.id),
    getSiteSettings(),
    getAllSiteLogos(),
  ]);

  return (
    <AdminShell
      adminSlug={pathCfg.adminSlug}
      mosqueName={settings.mosque_name}
      logos={logos}
      permissions={Array.from(permissions)}
      userEmail={user.email ?? ""}
    >
      {children}
    </AdminShell>
  );
}
