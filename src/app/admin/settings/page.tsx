import { redirect } from "next/navigation";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { getSiteSettings } from "@/lib/logos/server";
import { SiteSettingsForm } from "@/components/admin/site-settings-form";

export default async function AdminSiteSettingsPage() {
  try {
    await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  } catch {
    redirect("/admin");
  }

  const settings = await getSiteSettings();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Identitas Situs</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Atur nama masjid, alamat, kontak, dan tautan media sosial.
        </p>
      </div>

      <SiteSettingsForm initial={settings} />
    </div>
  );
}
