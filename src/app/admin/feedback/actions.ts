"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function deleteFeedbackAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("feedbacks").delete().eq("id", id);

  await logActivity({
    actorId: userId,
    action: "feedback.deleted",
    targetType: "feedbacks",
    targetId: id,
  });

  revalidatePath("/admin/feedback");
  revalidatePath("/kontak");
  revalidatePath("/");
}

export async function toggleFeedbackSectionAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const current = formData.get("enabled") === "true";
  const next = !current;

  const supabase = await createClient();
  await supabase
    .from("site_settings")
    .update({
      feedback_enabled: next,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  await logActivity({
    actorId: userId,
    action: next ? "feedback.section_enabled" : "feedback.section_disabled",
    targetType: "site_settings",
    targetId: "1",
    metadata: { feedback_enabled: next },
  });

  revalidatePath("/admin/feedback");
  revalidatePath("/kontak");
  revalidatePath("/");
}
