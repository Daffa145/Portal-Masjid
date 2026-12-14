import { redirect } from "next/navigation";
import { LogoSlotCard } from "@/components/admin/logo-slot-card";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { LOGO_SLOTS } from "@/lib/logos/registry";
import { getAllSiteLogos } from "@/lib/logos/server";

export default async function AdminLogosPage() {
  try {
    await requirePermission(PERMISSIONS.LOGOS_MANAGE);
  } catch {
    redirect("/admin");
  }

  const logos = await getAllSiteLogos();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Pengaturan Logo</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Setiap penempatan logo memiliki slot tersendiri. Varian dark yang kosong otomatis
          menggunakan varian light, dan slot kosong menggunakan logo header.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {LOGO_SLOTS.flatMap((slot) =>
          slot.variants.map((variant) => {
            const existing = logos.find(
              (l) => l.slot_key === slot.key && l.variant === variant
            );
            return (
              <LogoSlotCard
                key={`${slot.key}-${variant}`}
                slot={slot}
                variant={variant}
                existing={existing}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
