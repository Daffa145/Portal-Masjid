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
