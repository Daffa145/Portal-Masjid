"use server";

import { revalidatePath } from "next/cache";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function updateProfilePageAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();

  if (!title) return;
  const supabase = await createClient();

  await supabase.from("pages").upsert({
    slug: "profil",
    title,
    content,
    updated_by: userId,
    updated_at: new Date().toISOString(),
  });

  revalidatePath("/admin/profile");
  revalidatePath("/admin/settings");
  revalidatePath("/profil");
}

export async function createBoardMembersBulkAction(
  rows: Array<{ name: string; position: string; sortOrder: number }>
): Promise<{ error?: string }> {
  await requirePermission(PERMISSIONS.SETTINGS_MANAGE);

  const validRows = rows
    .map((r) => ({
      name: r.name.trim(),
      position: r.position.trim(),
      sort_order: Number.isFinite(r.sortOrder) ? r.sortOrder : 0,
      is_active: true,
    }))
    .filter((r) => r.name.length > 0 && r.position.length > 0);

  if (validRows.length === 0) {
    return { error: "Minimal satu baris nama dan jabatan harus diisi." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("board_members").insert(validRows);
  if (error) return { error: error.message };

  revalidatePath("/admin/profile");
  revalidatePath("/admin/settings");
  revalidatePath("/profil");
  return {};
}

export async function createBoardMemberAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const name = String(formData.get("name") ?? "").trim();
  const position = String(formData.get("position") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 0);

  if (!name || !position) return;
  const supabase = await createClient();

  await supabase.from("board_members").insert({
    name,
    position,
    sort_order: sortOrder,
    is_active: true,
  });

  revalidatePath("/admin/profile");
  revalidatePath("/admin/settings");
  revalidatePath("/profil");
}

export async function updateBoardMemberAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const position = String(formData.get("position") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 0);
  if (!id || !name || !position) return;

  const supabase = await createClient();
  await supabase
    .from("board_members")
    .update({ name, position, sort_order: sortOrder })
    .eq("id", id);

  revalidatePath("/admin/profile");
  revalidatePath("/admin/settings");
  revalidatePath("/profil");
}

export async function toggleBoardMemberAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("board_members").update({ is_active: nextActive }).eq("id", id);

  revalidatePath("/admin/profile");
  revalidatePath("/admin/settings");
  revalidatePath("/profil");
}

export async function deleteBoardMemberAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("board_members").delete().eq("id", id);

  revalidatePath("/admin/profile");
  revalidatePath("/admin/settings");
  revalidatePath("/profil");
}
