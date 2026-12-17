"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, PermissionError, getUserPermissions } from "@/lib/auth/permissions";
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

async function requireDonationPermission(): Promise<{ userId: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new PermissionError("Autentikasi diperlukan.", 401);

  const perms = await getUserPermissions(user.id);
  if (!perms.has(PERMISSIONS.DONATION_MANAGE) && !perms.has(PERMISSIONS.FINANCE_MANAGE_FUNDS)) {
    throw new PermissionError("Akses ditolak: membutuhkan izin donation.manage.", 403);
  }
  return { userId: user.id };
}

async function uploadQrisFile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File
): Promise<string | null> {
  const ext = ALLOWED_TYPES[file.type];
  if (!ext || file.size <= 0 || file.size > MAX_BYTES || hasDangerousDoubleExtension(file.name)) {
    return null;
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!validateFileMagicBytes(buffer, file.type)) return null;
  const filePath = `qris/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage.from("donation-qris").upload(filePath, buffer, {
    contentType: file.type,
    upsert: true,
  });

  if (error) return null;
  const { data } = supabase.storage.from("donation-qris").getPublicUrl(filePath);
  return data.publicUrl;
}

async function removeQrisFile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  imageUrl: string | null | undefined
): Promise<void> {
  if (!imageUrl) return;
  const marker = "/storage/v1/object/public/donation-qris/";
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return;
  const filePath = imageUrl.slice(idx + marker.length);
  if (filePath) {
    await supabase.storage.from("donation-qris").remove([filePath]);
  }
}

// --- Rekening Donasi ---
export async function createDonationAccountAction(formData: FormData): Promise<void> {
  const { userId } = await requireDonationPermission();
  const bankName = String(formData.get("bankName") ?? "").trim();
  const accountNumber = String(formData.get("accountNumber") ?? "").trim();
  const accountHolder = String(formData.get("accountHolder") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 1) || 1;

  if (!bankName || !accountNumber || !accountHolder) return;

  const supabase = await createClient();
  const { data } = await supabase
    .from("donation_accounts")
    .insert({
      bank_name: bankName,
      account_number: accountNumber,
      account_holder: accountHolder,
      note,
      sort_order: sortOrder,
      is_active: true,
    })
    .select("id")
    .single();

  if (data) {
    await logActivity({
      actorId: userId,
      action: "donation.account_created",
      targetType: "donation_accounts",
      targetId: data.id,
      metadata: { bankName, accountNumber },
    });
  }

  revalidatePath("/admin/keuangan/donasi");
  revalidatePath("/");
}

export async function updateDonationAccountAction(formData: FormData): Promise<void> {
  const { userId } = await requireDonationPermission();
  const id = String(formData.get("id") ?? "");
  const bankName = String(formData.get("bankName") ?? "").trim();
  const accountNumber = String(formData.get("accountNumber") ?? "").trim();
  const accountHolder = String(formData.get("accountHolder") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 1) || 1;

  if (!id || !bankName || !accountNumber || !accountHolder) return;

  const supabase = await createClient();
  await supabase
    .from("donation_accounts")
    .update({
      bank_name: bankName,
      account_number: accountNumber,
      account_holder: accountHolder,
      note,
      sort_order: sortOrder,
    })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: "donation.account_updated",
    targetType: "donation_accounts",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/donasi");
  revalidatePath("/");
}

export async function toggleDonationAccountAction(formData: FormData): Promise<void> {
  await requireDonationPermission();
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("donation_accounts").update({ is_active: nextActive }).eq("id", id);

  revalidatePath("/admin/keuangan/donasi");
  revalidatePath("/");
}

export async function deleteDonationAccountAction(formData: FormData): Promise<void> {
  const { userId } = await requireDonationPermission();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("donation_accounts").delete().eq("id", id);

  await logActivity({
    actorId: userId,
    action: "donation.account_deleted",
    targetType: "donation_accounts",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/donasi");
  revalidatePath("/");
}

// --- QRIS Donasi ---
export async function createDonationQrisAction(formData: FormData): Promise<void> {
  const { userId } = await requireDonationPermission();
  const title = String(formData.get("title") ?? "").trim() || "QRIS Masjid";
  const note = String(formData.get("note") ?? "").trim();
  const file = formData.get("file") as File | null;

  if (!file || file.size <= 0) return;

  const supabase = await createClient();
  const imageUrl = await uploadQrisFile(supabase, file);
  if (!imageUrl) return;

  const { data } = await supabase
    .from("donation_qris")
    .insert({
      title,
      image_url: imageUrl,
      note,
      is_active: true,
    })
    .select("id")
    .single();

  if (data) {
    await logActivity({
      actorId: userId,
      action: "donation.qris_created",
      targetType: "donation_qris",
      targetId: data.id,
    });
  }

  revalidatePath("/admin/keuangan/donasi");
  revalidatePath("/");
}

export async function updateDonationQrisAction(formData: FormData): Promise<void> {
  const { userId } = await requireDonationPermission();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim() || "QRIS Masjid";
  const note = String(formData.get("note") ?? "").trim();
  const file = formData.get("file") as File | null;

  if (!id) return;

  const supabase = await createClient();
  const payload: Record<string, unknown> = { title, note };

  if (file && file.size > 0) {
    const { data: existing } = await supabase
      .from("donation_qris")
      .select("image_url")
      .eq("id", id)
      .single();

    const uploadedUrl = await uploadQrisFile(supabase, file);
    if (uploadedUrl) {
      payload.image_url = uploadedUrl;
      await removeQrisFile(supabase, existing?.image_url);
    }
  }

  await supabase.from("donation_qris").update(payload).eq("id", id);

  await logActivity({
    actorId: userId,
    action: "donation.qris_updated",
    targetType: "donation_qris",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/donasi");
  revalidatePath("/");
}

export async function toggleDonationQrisAction(formData: FormData): Promise<void> {
  await requireDonationPermission();
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("donation_qris").update({ is_active: nextActive }).eq("id", id);

  revalidatePath("/admin/keuangan/donasi");
  revalidatePath("/");
}

export async function deleteDonationQrisAction(formData: FormData): Promise<void> {
  const { userId } = await requireDonationPermission();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("donation_qris")
    .select("image_url")
    .eq("id", id)
    .single();

  await removeQrisFile(supabase, existing?.image_url);
  await supabase.from("donation_qris").delete().eq("id", id);

  await logActivity({
    actorId: userId,
    action: "donation.qris_deleted",
    targetType: "donation_qris",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/donasi");
  revalidatePath("/");
}
