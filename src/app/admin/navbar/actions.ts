"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function toggleNavItemAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const key = String(formData.get("key") ?? "").trim();
  const nextActive = formData.get("nextActive") === "true";
  if (!key) return;

  const supabase = await createClient();
  await supabase.from("site_nav_items").update({ is_active: nextActive }).eq("key", key);

  await logActivity({
    actorId: userId,
    action: nextActive ? "navbar.item_activated" : "navbar.item_deactivated",
    targetType: "site_nav_items",
    targetId: key,
  });

  revalidatePath("/admin/navbar");
  revalidatePath("/", "layout");
}
