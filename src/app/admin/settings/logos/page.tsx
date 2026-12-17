import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { LogoSlotCard } from "@/components/admin/logo-slot-card";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { LOGO_SLOTS } from "@/lib/logos/registry";
import { getAllSiteLogos } from "@/lib/logos/server";

export default async function AdminLogosPage() {
  try {
    await requirePermission(PERMISSIONS.LOGOS_MANAGE);
  } catch {
    redirect(adminPath());
  }

  const logos = await getAllSiteLogos();
  const mainSlot = LOGO_SLOTS.find((s) => s.key === "header") ?? LOGO_SLOTS[0];
  const existing = logos.find((l) => l.slot_key === mainSlot.key && l.variant === "light");

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Pengaturan Logo</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Unggah satu logo utama masjid. Logo ini akan otomatis digunakan di seluruh halaman
          publik dan portal admin.
        </p>
      </div>

      <LogoSlotCard slot={mainSlot} variant="light" existing={existing} />
    </div>
  );
}
