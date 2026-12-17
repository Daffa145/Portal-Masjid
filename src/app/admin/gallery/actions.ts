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

const MAX_BYTES = 4 * 1024 * 1024;

async function uploadGalleryFile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File
): Promise<string | null> {
  const ext = ALLOWED_TYPES[file.type];
  if (!ext || file.size <= 0 || file.size > MAX_BYTES || hasDangerousDoubleExtension(file.name)) {
    return null;
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validateFileMagicBytes(buffer, file.type)) return null;
  const filePath = `photos/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from("gallery").upload(filePath, buffer, {
    contentType: file.type,
    upsert: true,
  });

  if (error) return null;
  const { data } = supabase.storage.from("gallery").getPublicUrl(filePath);
  return data.publicUrl;
}

async function removeGalleryFile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  imageUrl: string | null | undefined
): Promise<void> {
  if (!imageUrl) return;
  const marker = "/storage/v1/object/public/gallery/";
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return;
  const filePath = imageUrl.slice(idx + marker.length);
  if (filePath) {
    await supabase.storage.from("gallery").remove([filePath]);
  }
}

export async function createGalleryAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.GALLERY_MANAGE);
  const title = String(formData.get("title") ?? "").trim();
  const caption = String(formData.get("caption") ?? "").trim();
  const urlInput = String(formData.get("imageUrl") ?? "").trim();
  const file = formData.get("file") as File | null;

  if (!title) return;

  const supabase = await createClient();
  let finalImageUrl = urlInput;

  if (file && file.size > 0) {
    const uploadedUrl = await uploadGalleryFile(supabase, file);
    if (uploadedUrl) finalImageUrl = uploadedUrl;
  }

  if (!finalImageUrl) return;

  await supabase.from("gallery").insert({
    title,
    image_url: finalImageUrl,
    caption,
    is_published: true,
    author_id: userId,
  });

  revalidatePath("/admin/gallery");
  revalidatePath("/admin/settings");
  revalidatePath("/galeri");
}

export async function updateGalleryAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.GALLERY_MANAGE);
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const caption = String(formData.get("caption") ?? "").trim();
  const urlInput = String(formData.get("imageUrl") ?? "").trim();
  const file = formData.get("file") as File | null;

  if (!id || !title) return;

  const supabase = await createClient();
  let finalImageUrl = urlInput;

  if (file && file.size > 0) {
    const { data: existing } = await supabase
      .from("gallery")
      .select("image_url")
      .eq("id", id)
      .single();

    const uploadedUrl = await uploadGalleryFile(supabase, file);
    if (uploadedUrl) {
      finalImageUrl = uploadedUrl;
      await removeGalleryFile(supabase, existing?.image_url);
    }
  }

  if (!finalImageUrl) return;

  await supabase
    .from("gallery")
    .update({ title, image_url: finalImageUrl, caption })
    .eq("id", id);

  revalidatePath("/admin/gallery");
  revalidatePath("/admin/settings");
  revalidatePath("/galeri");
}

export async function toggleGalleryAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.GALLERY_MANAGE);
  const id = String(formData.get("id") ?? "");
  const nextPublished = formData.get("nextPublished") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("gallery").update({ is_published: nextPublished }).eq("id", id);

  revalidatePath("/admin/gallery");
  revalidatePath("/admin/settings");
  revalidatePath("/galeri");
}

export async function deleteGalleryAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.GALLERY_MANAGE);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("gallery")
    .select("image_url")
    .eq("id", id)
    .single();

  await removeGalleryFile(supabase, existing?.image_url);
  await supabase.from("gallery").delete().eq("id", id);

  revalidatePath("/admin/gallery");
  revalidatePath("/admin/settings");
  revalidatePath("/galeri");
}
