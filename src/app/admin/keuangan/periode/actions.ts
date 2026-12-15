"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function closePeriodAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_CLOSE_PERIOD);
  const month = String(formData.get("month") ?? "").trim();
  if (!month) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("finance_close_period", { p_month: month });
  if (error) return;

  await logActivity({
    actorId: userId,
    action: "finance.period_closed",
    targetType: "finance_periods",
    targetId: month,
  });

  revalidatePath("/admin/keuangan/periode");
  revalidatePath("/admin/keuangan");
}

export async function reopenPeriodAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_CLOSE_PERIOD);
  const month = String(formData.get("month") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  if (!month || !reason) return;

  const supabase = await createClient();
  const { error } = await supabase.rpc("finance_reopen_period", {
    p_month: month,
    p_reason: reason,
  });
  if (error) return;

  await logActivity({
    actorId: userId,
    action: "finance.period_reopened",
    targetType: "finance_periods",
    targetId: month,
    metadata: { reason },
  });

  revalidatePath("/admin/keuangan/periode");
  revalidatePath("/laporan-keuangan");
}

export async function togglePublishPeriodAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_PUBLISH);
  const month = String(formData.get("month") ?? "").trim();
  const nextPublish = formData.get("nextPublish") === "true";
  if (!month) return;

  const supabase = await createClient();
  await supabase
    .from("finance_periods")
    .update({
      is_published: nextPublish,
      published_by: nextPublish ? userId : null,
      published_at: nextPublish ? new Date().toISOString() : null,
    })
    .eq("month", month);

  await logActivity({
    actorId: userId,
    action: nextPublish ? "finance.period_published" : "finance.period_unpublished",
    targetType: "finance_periods",
    targetId: month,
  });

  revalidatePath("/admin/keuangan/periode");
  revalidatePath("/laporan-keuangan");
  revalidatePath(`/laporan-keuangan/${month}`);
}
