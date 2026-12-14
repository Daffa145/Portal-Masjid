import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminTopbar } from "@/components/admin/admin-topbar";
import { getUserPermissions } from "@/lib/auth/permissions";
import { getAllSiteLogos, getSiteSettings } from "@/lib/logos/server";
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
    redirect("/login");
  }

  const [permissions, settings, logos] = await Promise.all([
    getUserPermissions(user.id),
    getSiteSettings(),
    getAllSiteLogos(),
  ]);

  return (
    <div className="flex min-h-screen bg-[var(--bg-secondary)]">
      <AdminSidebar
        mosqueName={settings.mosque_name}
        logos={logos}
        permissions={Array.from(permissions)}
      />
      <div className="flex flex-1 flex-col">
        <AdminTopbar userEmail={user.email ?? ""} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
