"use server";

import { revalidatePath } from "next/cache";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import {
  hasDangerousDoubleExtension,
  validateFileMagicBytes,
} from "@/lib/storage/upload-validation";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

const MAX_BYTES = 2 * 1024 * 1024;

async function uploadEventImage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File
): Promise<string | null> {
  const ext = ALLOWED_TYPES[file.type];
  if (!ext || file.size <= 0 || file.size > MAX_BYTES || hasDangerousDoubleExtension(file.name)) {
    return null;
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validateFileMagicBytes(buffer, file.type)) return null;
  const filePath = `covers/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from("events").upload(filePath, buffer, {
    contentType: file.type,
    upsert: true,
  });

  if (error) return null;
  const { data } = supabase.storage.from("events").getPublicUrl(filePath);
  return data.publicUrl;
}

async function removeEventImage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  imageUrl: string | null | undefined
): Promise<void> {
  if (!imageUrl) return;
  const marker = "/storage/v1/object/public/events/";
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return;
  const filePath = imageUrl.slice(idx + marker.length);
  if (filePath) {
    await supabase.storage.from("events").remove([filePath]);
  }
}

export async function createEventAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.EVENTS_MANAGE);
  const title = String(formData.get("title") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const startsAt = String(formData.get("startsAt") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const file = formData.get("file") as File | null;

  if (!title || !startsAt) return;

  const supabase = await createClient();
  let imageUrl: string | null = null;
  if (file && file.size > 0) {
    imageUrl = await uploadEventImage(supabase, file);
  }

  await supabase.from("events").insert({
    title,
    location,
    starts_at: new Date(startsAt).toISOString(),
    description,
    image_url: imageUrl,
    is_published: true,
    author_id: userId,
  });

  revalidatePath("/admin/events");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

export async function updateEventAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.EVENTS_MANAGE);
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const startsAt = String(formData.get("startsAt") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const file = formData.get("file") as File | null;
  if (!id || !title || !startsAt) return;

  const supabase = await createClient();
  const updatePayload: Record<string, unknown> = {
    title,
    location,
    starts_at: new Date(startsAt).toISOString(),
    description,
  };

  if (file && file.size > 0) {
    const { data: existing } = await supabase
      .from("events")
      .select("image_url")
      .eq("id", id)
      .single();

    const uploadedUrl = await uploadEventImage(supabase, file);
    if (uploadedUrl) {
      updatePayload.image_url = uploadedUrl;
      await removeEventImage(supabase, existing?.image_url);
    }
  }

  await supabase.from("events").update(updatePayload).eq("id", id);

  revalidatePath("/admin/events");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

export async function toggleEventAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.EVENTS_MANAGE);
  const id = String(formData.get("id") ?? "");
  const nextPublished = formData.get("nextPublished") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("events").update({ is_published: nextPublished }).eq("id", id);

  revalidatePath("/admin/events");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

export async function deleteEventAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.EVENTS_MANAGE);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("events")
    .select("image_url")
    .eq("id", id)
    .single();

  await removeEventImage(supabase, existing?.image_url);
  await supabase.from("events").delete().eq("id", id);

  revalidatePath("/admin/events");
  revalidatePath("/admin/settings");
  revalidatePath("/");
}
