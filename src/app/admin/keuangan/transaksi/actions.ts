"use server";
import { adminPath } from "@/lib/paths";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import {
  ALLOWED_ATTACHMENT_TYPES,
  MAX_ATTACHMENTS_PER_TX,
  MAX_ATTACHMENT_BYTES,
  validateFinanceAmount,
} from "@/lib/finance/validation";
import { createClient } from "@/lib/supabase/server";
import {
  hasDangerousDoubleExtension,
  validateFileMagicBytes,
} from "@/lib/storage/upload-validation";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export async function createFinanceTransactionAction(
  _prev: { error?: string } | null,
  formData: FormData
): Promise<{ error?: string }> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_CREATE);

  const kind = String(formData.get("kind") ?? "pemasukan");
  const txDate = String(formData.get("txDate") ?? "").trim();
  const amount = Math.round(Number(String(formData.get("amount") ?? "0").replace(/\D/g, "")));
  const idempotencyKey = String(formData.get("idempotencyKey") ?? "").trim();

  if (!txDate) return { error: "Tanggal transaksi wajib diisi." };

  const amountCheck = validateFinanceAmount(amount);
  if (!amountCheck.valid) return { error: amountCheck.error };

  const supabase = await createClient();

  if (kind === "transfer_dana") {
    const accountId = String(formData.get("accountId") ?? "");
    const fromFundId = String(formData.get("fromFundId") ?? "");
    const toFundId = String(formData.get("toFundId") ?? "");
    const reason = String(formData.get("internalNote") ?? "").trim();

    const { data, error } = await supabase.rpc("finance_create_fund_transfer", {
      p_tx_date: txDate,
      p_account_id: accountId,
      p_from_fund_id: fromFundId,
      p_to_fund_id: toFundId,
      p_amount: amount,
      p_reason: reason,
    });

    if (error) return { error: error.message };

    await logActivity({
      actorId: userId,
      action: "finance.fund_transfer_created",
      targetType: "finance_transactions",
      targetId: String(data),
      metadata: { txDate, amount, fromFundId, toFundId, reason },
    });
  } else if (kind === "transfer_akun") {
    const fromAccountId = String(formData.get("fromAccountId") ?? "");
    const toAccountId = String(formData.get("toAccountId") ?? "");
    const fundId = String(formData.get("fundId") ?? "");
    const note = String(formData.get("internalNote") ?? "").trim();

    const { data, error } = await supabase.rpc("finance_create_account_transfer", {
      p_tx_date: txDate,
      p_from_account_id: fromAccountId,
      p_to_account_id: toAccountId,
      p_fund_id: fundId,
      p_amount: amount,
      p_note: note,
    });

    if (error) return { error: error.message };

    await logActivity({
      actorId: userId,
      action: "finance.account_transfer_created",
      targetType: "finance_transactions",
      targetId: String(data),
      metadata: { txDate, amount, fromAccountId, toAccountId },
    });
  } else {
    const accountId = String(formData.get("accountId") ?? "");
    const fundId = String(formData.get("fundId") ?? "");
    const categoryId = String(formData.get("categoryId") ?? "");
    const internalNote = String(formData.get("internalNote") ?? "").trim();
    const publicNote = String(formData.get("publicNote") ?? "").trim();
    const donorName = String(formData.get("donorName") ?? "").trim();
    const donorPublic = formData.get("donorPublic") === "on";

    const { data: txId, error } = await supabase.rpc("finance_create_transaction", {
      p_tx_date: txDate,
      p_kind: kind,
      p_account_id: accountId,
      p_fund_id: fundId,
      p_category_id: categoryId,
      p_amount: amount,
      p_internal_note: internalNote,
      p_public_note: publicNote,
      p_donor_name: donorName,
      p_donor_public: donorPublic,
      p_idempotency_key: idempotencyKey || null,
    });

    if (error) return { error: error.message };

    // Upload lampiran bukti (maks 3 file, maks 5 MB)
    const files = formData
      .getAll("attachments")
      .filter((f): f is File => f instanceof File && f.size > 0)
      .slice(0, MAX_ATTACHMENTS_PER_TX);

    const [year, month] = txDate.split("-");
    for (const file of files) {
      if (
        !ALLOWED_ATTACHMENT_TYPES.includes(file.type as (typeof ALLOWED_ATTACHMENT_TYPES)[number]) ||
        file.size > MAX_ATTACHMENT_BYTES ||
        hasDangerousDoubleExtension(file.name)
      ) {
        continue;
      }
      const ext = MIME_TO_EXT[file.type] ?? "bin";
      const filePath = `finance/${year}/${month}/${txId}/${crypto.randomUUID()}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      if (!validateFileMagicBytes(buffer, file.type)) {
        continue;
      }

      const { error: upErr } = await supabase.storage
        .from("finance-attachments")
        .upload(filePath, buffer, { contentType: file.type, upsert: false });

      if (!upErr) {
        await supabase.from("finance_attachments").insert({
          transaction_id: txId,
          file_path: filePath,
          mime_type: file.type,
          file_size: file.size,
          uploaded_by: userId,
        });
      }
    }

    await logActivity({
      actorId: userId,
      action: "finance.transaction_created",
      targetType: "finance_transactions",
      targetId: String(txId),
      metadata: { kind, txDate, amount },
    });
  }

  revalidatePath("/admin/keuangan");
  revalidatePath("/admin/keuangan/transaksi");
  redirect(adminPath("/keuangan/transaksi"));
}

export async function updateFinanceTransactionAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_EDIT);
  const id = String(formData.get("id") ?? "");
  const internalNote = String(formData.get("internalNote") ?? "").trim();
  const publicNote = String(formData.get("publicNote") ?? "").trim();
  const donorName = String(formData.get("donorName") ?? "").trim();
  const donorPublic = formData.get("donorPublic") === "on";

  if (!id) return;

  const supabase = await createClient();
  const { data: before } = await supabase
    .from("finance_transactions")
    .select("tx_date, status, internal_note, public_note, donor_name, donor_public")
    .eq("id", id)
    .single();

  if (!before || before.status !== "aktif") return;

  const ym = String(before.tx_date).slice(0, 7);
  const { data: period } = await supabase
    .from("finance_periods")
    .select("status")
    .eq("month", ym)
    .single();

  if (period?.status === "ditutup") return;

  await supabase
    .from("finance_transactions")
    .update({
      internal_note: internalNote,
      public_note: publicNote,
      donor_name: donorName,
      donor_public: donorPublic,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  await logActivity({
    actorId: userId,
    action: "finance.transaction_updated",
    targetType: "finance_transactions",
    targetId: id,
    metadata: {
      before: {
        internal_note: before.internal_note,
        public_note: before.public_note,
        donor_name: before.donor_name,
        donor_public: before.donor_public,
      },
      after: { internalNote, publicNote, donorName, donorPublic },
    },
  });

  revalidatePath(`${adminPath("/keuangan/transaksi/${id}")}`);
  revalidatePath("/admin/keuangan/transaksi");
}

export async function voidFinanceTransactionAction(
  _prev: { error?: string } | null,
  formData: FormData
): Promise<{ error?: string }> {
  const { userId } = await requirePermission(PERMISSIONS.FINANCE_VOID);
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  if (!id || !reason) {
    return { error: "Alasan pembatalan (void) wajib diisi." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("finance_void_transaction", {
    p_tx_id: id,
    p_reason: reason,
  });

  if (error) return { error: error.message };

  await logActivity({
    actorId: userId,
    action: "finance.transaction_voided",
    targetType: "finance_transactions",
    targetId: id,
    metadata: { reason },
  });

  revalidatePath(`${adminPath("/keuangan/transaksi/${id}")}`);
  revalidatePath("/admin/keuangan/transaksi");
  revalidatePath("/admin/keuangan");
  return {};
}
