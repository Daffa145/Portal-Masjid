"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export interface JumatActionResult {
  error?: string;
  success?: string;
}

export async function createJumatScheduleAction(
  _prev: JumatActionResult | null,
  formData: FormData
): Promise<JumatActionResult> {
  const { userId } = await requirePermission(PERMISSIONS.PRAYER_MANAGE);

  const scheduleDate = String(formData.get("scheduleDate") ?? "").trim();
  const khatib = String(formData.get("khatib") ?? "").trim();
  const imam = String(formData.get("imam") ?? "").trim();
  const muadzin = String(formData.get("muadzin") ?? "").trim();
  const sermonTitle = String(formData.get("sermonTitle") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduleDate)) {
    return { error: "Tanggal pelaksanaan tidak valid." };
  }
  if (khatib.length < 2 || khatib.length > 100) {
    return { error: "Nama Khatib harus diisi (2–100 karakter)." };
  }
  if (imam.length < 2 || imam.length > 100) {
    return { error: "Nama Imam harus diisi (2–100 karakter)." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jumat_schedules")
    .insert({
      schedule_date: scheduleDate,
      khatib,
      imam,
      muadzin,
      sermon_title: sermonTitle,
      notes,
      is_published: true,
      created_by: userId,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Gagal menambahkan jadwal." };
  }

  await logActivity({
    actorId: userId,
    action: "prayer.jumat_created",
    targetType: "jumat_schedules",
    targetId: data.id,
    metadata: { scheduleDate, khatib, imam },
  });

  revalidatePath("/admin/jadwal-jumat");
  revalidatePath("/jadwal-jumat");
  revalidatePath("/");

  return { success: `Jadwal Jumat ${scheduleDate} berhasil ditambahkan.` };
}

export async function updateJumatScheduleAction(
  _prev: JumatActionResult | null,
  formData: FormData
): Promise<JumatActionResult> {
  const { userId } = await requirePermission(PERMISSIONS.PRAYER_MANAGE);

  const id = String(formData.get("id") ?? "").trim();
  const scheduleDate = String(formData.get("scheduleDate") ?? "").trim();
  const khatib = String(formData.get("khatib") ?? "").trim();
  const imam = String(formData.get("imam") ?? "").trim();
  const muadzin = String(formData.get("muadzin") ?? "").trim();
  const sermonTitle = String(formData.get("sermonTitle") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!id) return { error: "ID jadwal tidak valid." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduleDate)) {
    return { error: "Tanggal pelaksanaan tidak valid." };
  }
  if (khatib.length < 2 || khatib.length > 100) {
    return { error: "Nama Khatib harus diisi (2–100 karakter)." };
  }
  if (imam.length < 2 || imam.length > 100) {
    return { error: "Nama Imam harus diisi (2–100 karakter)." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("jumat_schedules")
    .update({
      schedule_date: scheduleDate,
      khatib,
      imam,
      muadzin,
      sermon_title: sermonTitle,
      notes,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { error: error.message };

  await logActivity({
    actorId: userId,
    action: "prayer.jumat_updated",
    targetType: "jumat_schedules",
    targetId: id,
    metadata: { scheduleDate, khatib, imam },
  });

  revalidatePath("/admin/jadwal-jumat");
  revalidatePath("/jadwal-jumat");
  revalidatePath("/");

  return { success: `Jadwal Jumat ${scheduleDate} berhasil diperbarui.` };
}

export async function toggleJumatPublishedAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.PRAYER_MANAGE);
  const id = String(formData.get("id") ?? "").trim();
  const current = formData.get("isPublished") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from("jumat_schedules")
    .update({ is_published: !current, updated_at: new Date().toISOString() })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: !current ? "prayer.jumat_published" : "prayer.jumat_unpublished",
    targetType: "jumat_schedules",
    targetId: id,
  });

  revalidatePath("/admin/jadwal-jumat");
  revalidatePath("/jadwal-jumat");
  revalidatePath("/");
}

export async function deleteJumatScheduleAction(formData: FormData): Promise<JumatActionResult> {
  const { userId } = await requirePermission(PERMISSIONS.PRAYER_MANAGE);
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { error: "ID jadwal tidak valid." };

  const supabase = await createClient();
  const { error } = await supabase.from("jumat_schedules").delete().eq("id", id);
  if (error) return { error: error.message };

  await logActivity({
    actorId: userId,
    action: "prayer.jumat_deleted",
    targetType: "jumat_schedules",
    targetId: id,
  });

  revalidatePath("/admin/jadwal-jumat");
  revalidatePath("/jadwal-jumat");
  revalidatePath("/");

  return { success: "Jadwal petugas Jumat berhasil dihapus." };
}
