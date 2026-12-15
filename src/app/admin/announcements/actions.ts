"use server";

import { revalidatePath } from "next/cache";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function createAnnouncementAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.ANNOUNCEMENTS_MANAGE);
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const rawDuration = String(formData.get("tickerDuration") ?? "").trim();
  const parsedDuration = Number(rawDuration);
  const startsAt = String(formData.get("startsAt") ?? "").trim() || null;
  const endsAt = String(formData.get("endsAt") ?? "").trim() || null;
  if (!title || rawDuration === "" || !Number.isFinite(parsedDuration)) return;
  if (startsAt && endsAt && startsAt > endsAt) return;

  const tickerDuration = Math.min(120, Math.max(5, Math.round(parsedDuration)));
  const supabase = await createClient();
  await supabase.from("announcements").insert({
    title,
    content,
    ticker_duration: tickerDuration,
    starts_at: startsAt,
    ends_at: endsAt,
    is_active: true,
    author_id: userId,
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

export async function updateAnnouncementAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.ANNOUNCEMENTS_MANAGE);
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const rawDuration = String(formData.get("tickerDuration") ?? "").trim();
  const parsedDuration = Number(rawDuration);
  const startsAt = String(formData.get("startsAt") ?? "").trim() || null;
  const endsAt = String(formData.get("endsAt") ?? "").trim() || null;
  if (!id || !title || rawDuration === "" || !Number.isFinite(parsedDuration)) return;
  if (startsAt && endsAt && startsAt > endsAt) return;

  const tickerDuration = Math.min(120, Math.max(5, Math.round(parsedDuration)));
  const supabase = await createClient();
  await supabase
    .from("announcements")
    .update({
      title,
      content,
      ticker_duration: tickerDuration,
      starts_at: startsAt,
      ends_at: endsAt,
    })
    .eq("id", id);

  revalidatePath("/admin/announcements");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

export async function toggleAnnouncementAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.ANNOUNCEMENTS_MANAGE);
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("announcements").update({ is_active: nextActive }).eq("id", id);

  revalidatePath("/admin/announcements");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

export async function deleteAnnouncementAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.ANNOUNCEMENTS_MANAGE);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("announcements").delete().eq("id", id);

  revalidatePath("/admin/announcements");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}
