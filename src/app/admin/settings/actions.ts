"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function updateSiteSettingsAction(
  _prevState: { error?: string; success?: boolean } | null,
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const { userId } = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);

  const mosque_name = String(formData.get("mosque_name") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();
  const rawLat = String(formData.get("latitude") ?? "").trim();
  const rawLng = String(formData.get("longitude") ?? "").trim();
  const latitude = rawLat !== "" && Number.isFinite(Number(rawLat)) ? Number(rawLat) : null;
  const longitude = rawLng !== "" && Number.isFinite(Number(rawLng)) ? Number(rawLng) : null;
  const instagram = String(formData.get("instagram") ?? "").trim();
  const youtube = String(formData.get("youtube") ?? "").trim();
  const facebook = String(formData.get("facebook") ?? "").trim();

  if (!mosque_name) {
    return { error: "Nama masjid wajib diisi." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("site_settings")
    .update({
      mosque_name,
      tagline,
      address,
      phone,
      email,
      whatsapp,
      latitude,
      longitude,
      social_links: { instagram, youtube, facebook },
      updated_by: userId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  if (error) return { error: error.message };

  await logActivity({
    actorId: userId,
    action: "settings.updated",
    targetType: "site_settings",
    targetId: "1",
    metadata: { mosque_name },
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return { success: true };
}
