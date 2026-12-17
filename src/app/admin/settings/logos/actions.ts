"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { getLogoSlot, LogoVariant } from "@/lib/logos/registry";
import { sanitizeSvg, validateLogoUpload } from "@/lib/logos/validation";
import {
  hasDangerousDoubleExtension,
  validateFileMagicBytes,
} from "@/lib/storage/upload-validation";
import { createClient } from "@/lib/supabase/server";

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

export async function uploadLogoAction(formData: FormData): Promise<{ error?: string }> {
  const { userId } = await requirePermission(PERMISSIONS.LOGOS_MANAGE);

  const slotKey = String(formData.get("slotKey") ?? "");
  const variant = String(formData.get("variant") ?? "default") as LogoVariant;
  const altText = String(formData.get("altText") ?? "").trim();
  const width = formData.get("width") ? Number(formData.get("width")) : undefined;
  const height = formData.get("height") ? Number(formData.get("height")) : undefined;
  const file = formData.get("file") as File | null;

  const slot = getLogoSlot(slotKey);
  if (!slot) return { error: "Slot logo tidak dikenal." };
  if (!slot.variants.includes(variant)) return { error: "Varian logo tidak valid untuk slot ini." };
  if (!file) return { error: "File logo wajib dipilih." };
  if (hasDangerousDoubleExtension(file.name)) {
    return { error: "Nama file tidak diizinkan (ekstensi ganda berbahaya)." };
  }

  const validation = validateLogoUpload({
    slot,
    mimeType: file.type,
    fileSize: file.size,
    width,
    height,
  });

  if (!validation.valid) {
    return { error: validation.error };
  }

  let fileBuffer: Buffer = Buffer.from(await file.arrayBuffer());
  if (!validateFileMagicBytes(fileBuffer, file.type)) {
    return { error: "Isi file tidak cocok dengan tipe gambar yang dipilih." };
  }
  if (file.type === "image/svg+xml") {
    const sanitized = sanitizeSvg(fileBuffer.toString("utf-8"));
    fileBuffer = Buffer.from(sanitized, "utf-8");
  }

  const ext = MIME_TO_EXT[file.type] ?? "png";
  const filePath = `${slotKey}/${variant}-${Date.now()}.${ext}`;

  const supabase = await createClient();

  // Hapus file lama di Supabase Storage jika ada
  const { data: existing } = await supabase
    .from("site_logos")
    .select("file_path")
    .eq("slot_key", slotKey)
    .eq("variant", variant)
    .single();

  if (existing?.file_path) {
    await supabase.storage.from("site-logos").remove([existing.file_path]);
  }

  const { error: uploadError } = await supabase.storage
    .from("site-logos")
    .upload(filePath, fileBuffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) return { error: uploadError.message };

  const { data: publicUrlData } = supabase.storage.from("site-logos").getPublicUrl(filePath);

  const { error: dbError } = await supabase.from("site_logos").upsert(
    {
      slot_key: slotKey,
      variant,
      file_path: filePath,
      public_url: publicUrlData.publicUrl,
      alt_text: altText || slot.label,
      width: width ?? null,
      height: height ?? null,
      mime_type: file.type,
      file_size: fileBuffer.byteLength,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "slot_key,variant" }
  );

  if (dbError) return { error: dbError.message };

  await logActivity({
    actorId: userId,
    action: "logos.uploaded",
    targetType: "site_logos",
    targetId: `${slotKey}:${variant}`,
    metadata: { mimeType: file.type, size: fileBuffer.byteLength },
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings/logos");
  return {};
}

export async function deleteLogoAction(params: {
  slotKey: string;
  variant: LogoVariant;
}): Promise<{ error?: string }> {
  const { userId } = await requirePermission(PERMISSIONS.LOGOS_MANAGE);
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("site_logos")
    .select("file_path")
    .eq("slot_key", params.slotKey)
    .eq("variant", params.variant)
    .single();

  if (existing?.file_path) {
    await supabase.storage.from("site-logos").remove([existing.file_path]);
  }

  const { error } = await supabase
    .from("site_logos")
    .delete()
    .eq("slot_key", params.slotKey)
    .eq("variant", params.variant);

  if (error) return { error: error.message };

  await logActivity({
    actorId: userId,
    action: "logos.deleted",
    targetType: "site_logos",
    targetId: `${params.slotKey}:${params.variant}`,
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings/logos");
  return {};
}
