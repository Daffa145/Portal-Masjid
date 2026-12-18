"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export interface DoaActionResult {
  error?: string;
  success?: string;
}

export async function createDoaAction(
  _prev: DoaActionResult | null,
  formData: FormData
): Promise<DoaActionResult> {
  const { userId } = await requirePermission(PERMISSIONS.DOA_MANAGE);

  const type = formData.get("type") === "dzikir" ? "dzikir" : "doa";
  const category = String(formData.get("category") ?? "Umum").trim() || "Umum";
  const title = String(formData.get("title") ?? "").trim();
  const arabic = String(formData.get("arabic") ?? "").trim();
  const latin = String(formData.get("latin") ?? "").trim();
  const translation = String(formData.get("translation") ?? "").trim();
  const source = String(formData.get("source") ?? "").trim();
  const rawRepeat = String(formData.get("repeatCount") ?? "").trim();
  const repeatCount =
    rawRepeat !== "" && Number.isFinite(Number(rawRepeat)) && Number(rawRepeat) > 0
      ? Math.round(Number(rawRepeat))
      : null;
  const sortOrder = Number.isFinite(Number(formData.get("sortOrder")))
    ? Math.round(Number(formData.get("sortOrder")))
    : 0;

  if (title.length < 2 || title.length > 120) {
    return { error: "Judul doa/dzikir harus diisi (2–120 karakter)." };
  }
  if (!arabic) {
    return { error: "Teks Arab wajib diisi." };
  }
  if (!translation) {
    return { error: "Arti / terjemahan wajib diisi." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("doa_dzikir")
    .insert({
      type,
      category,
      title,
      arabic,
      latin,
      translation,
      source,
      repeat_count: type === "dzikir" ? repeatCount : null,
      sort_order: sortOrder,
      is_published: true,
      created_by: userId,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Gagal menambahkan doa/dzikir." };
  }

  await logActivity({
    actorId: userId,
    action: "doa.created",
    targetType: "doa_dzikir",
    targetId: data.id,
    metadata: { type, title, category },
  });

  revalidatePath("/admin/doa");
  revalidatePath("/doa");
  revalidatePath("/");

  return { success: `"${title}" berhasil ditambahkan.` };
}

export async function updateDoaAction(
  _prev: DoaActionResult | null,
  formData: FormData
): Promise<DoaActionResult> {
  const { userId } = await requirePermission(PERMISSIONS.DOA_MANAGE);

  const id = String(formData.get("id") ?? "").trim();
  const type = formData.get("type") === "dzikir" ? "dzikir" : "doa";
  const category = String(formData.get("category") ?? "Umum").trim() || "Umum";
  const title = String(formData.get("title") ?? "").trim();
  const arabic = String(formData.get("arabic") ?? "").trim();
  const latin = String(formData.get("latin") ?? "").trim();
  const translation = String(formData.get("translation") ?? "").trim();
  const source = String(formData.get("source") ?? "").trim();
  const rawRepeat = String(formData.get("repeatCount") ?? "").trim();
  const repeatCount =
    rawRepeat !== "" && Number.isFinite(Number(rawRepeat)) && Number(rawRepeat) > 0
      ? Math.round(Number(rawRepeat))
      : null;
  const sortOrder = Number.isFinite(Number(formData.get("sortOrder")))
    ? Math.round(Number(formData.get("sortOrder")))
    : 0;

  if (!id) return { error: "ID data tidak valid." };
  if (title.length < 2 || title.length > 120) {
    return { error: "Judul doa/dzikir harus diisi (2–120 karakter)." };
  }
  if (!arabic) return { error: "Teks Arab wajib diisi." };
  if (!translation) return { error: "Arti / terjemahan wajib diisi." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("doa_dzikir")
    .update({
      type,
      category,
      title,
      arabic,
      latin,
      translation,
      source,
      repeat_count: type === "dzikir" ? repeatCount : null,
      sort_order: sortOrder,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { error: error.message };

  await logActivity({
    actorId: userId,
    action: "doa.updated",
    targetType: "doa_dzikir",
    targetId: id,
    metadata: { type, title, category },
  });

  revalidatePath("/admin/doa");
  revalidatePath("/doa");
  revalidatePath("/");

  return { success: `"${title}" berhasil diperbarui.` };
}

export async function toggleDoaPublishedAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.DOA_MANAGE);
  const id = String(formData.get("id") ?? "").trim();
  const current = formData.get("isPublished") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from("doa_dzikir")
    .update({ is_published: !current, updated_at: new Date().toISOString() })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: !current ? "doa.published" : "doa.unpublished",
    targetType: "doa_dzikir",
    targetId: id,
  });

  revalidatePath("/admin/doa");
  revalidatePath("/doa");
  revalidatePath("/");
}

export async function deleteDoaAction(formData: FormData): Promise<DoaActionResult> {
  const { userId } = await requirePermission(PERMISSIONS.DOA_MANAGE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { error: "ID data tidak valid." };

  const supabase = await createClient();
  const { error } = await supabase.from("doa_dzikir").delete().eq("id", id);
  if (error) return { error: error.message };

  await logActivity({
    actorId: userId,
    action: "doa.deleted",
    targetType: "doa_dzikir",
    targetId: id,
  });

  revalidatePath("/admin/doa");
  revalidatePath("/doa");
  revalidatePath("/");

  return { success: "Data doa/dzikir berhasil dihapus." };
}
