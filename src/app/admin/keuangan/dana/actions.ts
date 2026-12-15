"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function createFundAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const rawTarget = String(formData.get("targetAmount") ?? "").trim();
  const targetAmount = rawTarget !== "" && Number(rawTarget) > 0 ? Math.round(Number(rawTarget)) : null;
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;

  if (!name) return;

  const supabase = await createClient();
  const { data } = await supabase
    .from("finance_funds")
    .insert({
      name,
      type: "terikat",
      description,
      target_amount: targetAmount,
      sort_order: sortOrder,
      is_active: true,
    })
    .select("id")
    .single();

  if (data) {
    await logActivity({
      actorId: userId,
      action: "finance.fund_created",
      targetType: "finance_funds",
      targetId: data.id,
      metadata: { name, targetAmount },
    });
  }

  revalidatePath("/admin/keuangan/dana");
  revalidatePath("/admin/keuangan");
}

export async function updateFundAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const rawTarget = String(formData.get("targetAmount") ?? "").trim();
  const targetAmount = rawTarget !== "" && Number(rawTarget) > 0 ? Math.round(Number(rawTarget)) : null;
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;

  if (!id || !name) return;

  const supabase = await createClient();
  await supabase
    .from("finance_funds")
    .update({
      name,
      description,
      target_amount: targetAmount,
      sort_order: sortOrder,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: "finance.fund_updated",
    targetType: "finance_funds",
    targetId: id,
    metadata: { name, targetAmount },
  });

  revalidatePath("/admin/keuangan/dana");
  revalidatePath("/admin/keuangan");
}

export async function toggleFundAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!id) return;

  const supabase = await createClient();
  const { data: fund } = await supabase
    .from("finance_funds")
    .select("type")
    .eq("id", id)
    .single();

  if (!fund || (fund.type === "umum" && !nextActive)) return;

  // Jika menutup dana, pastikan saldo dana tersebut = 0
  if (!nextActive) {
    const { data: balances } = await supabase.rpc("finance_balances");
    const totalFundBalance = ((balances ?? []) as Array<{ fund_id: string; balance: number }>)
      .filter((b) => b.fund_id === id)
      .reduce((acc, b) => acc + Number(b.balance ?? 0), 0);

    if (totalFundBalance !== 0) {
      return;
    }
  }

  await supabase
    .from("finance_funds")
    .update({ is_active: nextActive, updated_at: new Date().toISOString() })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: nextActive ? "finance.fund_activated" : "finance.fund_closed",
    targetType: "finance_funds",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/dana");
  revalidatePath("/admin/keuangan");
}

export async function deleteFundAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_MANAGE_FUNDS);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { data: fund } = await supabase
    .from("finance_funds")
    .select("type")
    .eq("id", id)
    .single();

  if (!fund || fund.type === "umum") return;

  const { count } = await supabase
    .from("finance_transactions")
    .select("id", { count: "exact", head: true })
    .eq("fund_id", id);

  if ((count ?? 0) > 0) return;

  await supabase.from("finance_funds").delete().eq("id", id);

  await logActivity({
    actorId: userId,
    action: "finance.fund_deleted",
    targetType: "finance_funds",
    targetId: id,
  });

  revalidatePath("/admin/keuangan/dana");
  revalidatePath("/admin/keuangan");
}
