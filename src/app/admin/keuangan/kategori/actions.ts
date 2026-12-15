"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function createCategoryAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const name = String(formData.get("name") ?? "").trim();
  const kind = String(formData.get("kind") ?? "masuk") as "masuk" | "keluar";
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;

  if (!name) return;

  const supabase = await createClient();
  const { data } = await supabase
    .from("finance_categories")
    .insert({
      name,
      kind,
      is_system: false,
      is_active: true,
      sort_order: sortOrder,
    })
    .select("id")
    .single();

  if (data) {
    await logActivity({
      actorId: userId,
      action: "finance.category_created",
      targetType: "finance_categories",
      targetId: data.id,
      metadata: { name, kind },
    });
  }

  revalidatePath("/admin/keuangan/kategori");
}

export async function updateCategoryAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;

  if (!id || !name) return;

  const supabase = await createClient();
  const { data: cat } = await supabase
    .from("finance_categories")
    .select("is_system")
    .eq("id", id)
    .single();

  if (!cat || cat.is_system) return;

  await supabase
    .from("finance_categories")
    .update({ name, sort_order: sortOrder })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: "finance.category_updated",
    targetType: "finance_categories",
    targetId: id,
    metadata: { name },
  });

  revalidatePath("/admin/keuangan/kategori");
}

export async function toggleCategoryAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!id) return;

  const supabase = await createClient();
  const { data: cat } = await supabase
    .from("finance_categories")
    .select("is_system")
    .eq("id", id)
    .single();

  if (!cat || cat.is_system) return;

  await supabase.from("finance_categories").update({ is_active: nextActive }).eq("id", id);

  await logActivity({
    actorId: userId,
    action: nextActive ? "finance.category_activated" : "finance.category_deactivated",
    targetType: "finance_categories",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/kategori");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { data: cat } = await supabase
    .from("finance_categories")
    .select("is_system")
    .eq("id", id)
    .single();

  if (!cat || cat.is_system) return;

  const { count } = await supabase
    .from("finance_transactions")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);

  if ((count ?? 0) > 0) return;

  await supabase.from("finance_categories").delete().eq("id", id);

  await logActivity({
    actorId: userId,
    action: "finance.category_deleted",
    targetType: "finance_categories",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/kategori");
}
