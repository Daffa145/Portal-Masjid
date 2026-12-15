"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function createAccountAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "tunai") as "tunai" | "bank" | "lainnya";
  const bankName = String(formData.get("bankName") ?? "").trim();
  const accountNumber = String(formData.get("accountNumber") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;

  if (!name) return;

  const supabase = await createClient();
  const { data } = await supabase
    .from("finance_accounts")
    .insert({
      name,
      type,
      bank_name: bankName,
      account_number: accountNumber,
      sort_order: sortOrder,
      is_active: true,
    })
    .select("id")
    .single();

  if (data) {
    await logActivity({
      actorId: userId,
      action: "finance.account_created",
      targetType: "finance_accounts",
      targetId: data.id,
      metadata: { name, type },
    });
  }

  revalidatePath("/admin/keuangan/akun");
  revalidatePath("/admin/keuangan");
}

export async function updateAccountAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "tunai") as "tunai" | "bank" | "lainnya";
  const bankName = String(formData.get("bankName") ?? "").trim();
  const accountNumber = String(formData.get("accountNumber") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;

  if (!id || !name) return;

  const supabase = await createClient();
  await supabase
    .from("finance_accounts")
    .update({
      name,
      type,
      bank_name: bankName,
      account_number: accountNumber,
      sort_order: sortOrder,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: "finance.account_updated",
    targetType: "finance_accounts",
    targetId: id,
    metadata: { name, type },
  });

  revalidatePath("/admin/keuangan/akun");
  revalidatePath("/admin/keuangan");
}

export async function toggleAccountAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from("finance_accounts")
    .update({ is_active: nextActive, updated_at: new Date().toISOString() })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: nextActive ? "finance.account_activated" : "finance.account_deactivated",
    targetType: "finance_accounts",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/akun");
  revalidatePath("/admin/keuangan");
}

export async function deleteAccountAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { count } = await supabase
    .from("finance_transactions")
    .select("id", { count: "exact", head: true })
    .eq("account_id", id);

  // Akun yang sudah punya transaksi tidak boleh dihapus
  if ((count ?? 0) > 0) return;

  await supabase.from("finance_accounts").delete().eq("id", id);

  await logActivity({
    actorId: userId,
    action: "finance.account_deleted",
    targetType: "finance_accounts",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/akun");
  revalidatePath("/admin/keuangan");
}
