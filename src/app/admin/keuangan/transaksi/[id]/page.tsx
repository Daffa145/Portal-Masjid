import { adminPath } from "@/lib/paths";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { FinanceNav } from "@/components/admin/finance-nav";
import { EditModalButton } from "@/components/admin/icon-action-buttons";
import { VoidTransactionModal } from "@/components/admin/void-transaction-modal";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { formatRupiah } from "@/lib/finance/validation";
import { createClient } from "@/lib/supabase/server";
import { updateFinanceTransactionAction } from "../actions";

export default async function FinanceTransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  let permissions: Set<string>;
  try {
    const auth = await requirePermission(PERMISSIONS.FINANCE_VIEW);
    permissions = auth.permissions;
  } catch {
    redirect(adminPath());
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: tx } = await supabase
    .from("finance_transactions")
    .select(
      "*, finance_accounts(name), finance_funds(name), finance_categories(name), finance_attachments(id, file_path, mime_type, file_size)"
    )
    .eq("id", id)
    .single();

  if (!tx) notFound();

  const ym = String(tx.tx_date).slice(0, 7);
  const { data: period } = await supabase
    .from("finance_periods")
    .select("status")
    .eq("month", ym)
    .single();

  const isClosed = period?.status === "ditutup";
  const canEdit = permissions.has(PERMISSIONS.FINANCE_EDIT) && tx.status === "aktif" && !isClosed;
  const canVoid = permissions.has(PERMISSIONS.FINANCE_VOID) && tx.status === "aktif" && !isClosed;

  const attachments = (tx.finance_attachments ?? []) as Array<{
    id: string;
    file_path: string;
    mime_type: string;
    file_size: number;
  }>;

  const signedAttachments = await Promise.all(
    attachments.map(async (att) => {
      const { data } = await supabase.storage
        .from("finance-attachments")
        .createSignedUrl(att.file_path, 300);
      return { ...att, signedUrl: data?.signedUrl ?? null };
    })
  );

  const acc = tx.finance_accounts as unknown as { name?: string } | null;
  const fund = tx.finance_funds as unknown as { name?: string } | null;
  const cat = tx.finance_categories as unknown as { name?: string } | null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Detail Transaksi</h1>
      </div>

      <FinanceNav />

      <div>
        <Link
          href={adminPath("/keuangan/transaksi")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Daftar Transaksi</span>
        </Link>
      </div>

      <div className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="font-mono text-lg font-bold text-[var(--text-primary)]">{tx.number}</div>
            <div className="text-xs text-[var(--text-muted)]">
              Tanggal: {tx.tx_date} &bull; Jenis: {tx.kind} &bull; Status:{" "}
              <strong>{tx.status.toUpperCase()}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && (
              <EditModalButton title="Edit Keterangan Transaksi" action={updateFinanceTransactionAction}>
                <input type="hidden" name="id" value={tx.id} />
                <input
                  name="internalNote"
                  defaultValue={tx.internal_note}
                  placeholder="Keterangan internal"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
                <input
                  name="publicNote"
                  defaultValue={tx.public_note}
                  placeholder="Keterangan publik"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                />
                {tx.kind === "pemasukan" && (
                  <>
                    <input
                      name="donorName"
                      defaultValue={tx.donor_name}
                      placeholder="Nama donatur"
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                    />
                    <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        name="donorPublic"
                        defaultChecked={tx.donor_public}
                        className="h-4 w-4 accent-[var(--accent-primary)]"
                      />
                      <span>Tampilkan nama donatur di publik</span>
                    </label>
                  </>
                )}
              </EditModalButton>
            )}
            {canVoid && <VoidTransactionModal txId={tx.id} txNumber={tx.number} />}
          </div>
        </div>

        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Jumlah</div>
            <div className="text-xl font-bold text-[var(--text-primary)]">
              {tx.direction === "masuk" ? "+" : "-"}
              {formatRupiah(tx.amount)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Akun Kas / Dana / Kategori</div>
            <div className="font-medium text-[var(--text-primary)]">
              {acc?.name ?? "-"} &bull; {fund?.name ?? "-"} &bull; {cat?.name ?? "-"}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Keterangan Internal</div>
            <div className="text-[var(--text-secondary)]">{tx.internal_note || "-"}</div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Keterangan Publik</div>
            <div className="text-[var(--text-secondary)]">{tx.public_note || "-"}</div>
          </div>
        </div>

        {tx.status === "void" && (
          <div className="rounded-lg bg-[var(--status-danger-bg)] p-4 text-xs text-[var(--status-danger)]">
            <strong>Transaksi Dibatalkan (Void):</strong> {tx.void_reason}
          </div>
        )}

        {signedAttachments.length > 0 && (
          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
            <div className="text-xs font-semibold uppercase text-[var(--text-muted)]">
              Bukti Transaksi (Privat)
            </div>
            <div className="flex flex-wrap gap-3">
              {signedAttachments.map((att, idx) => (
                <a
                  key={att.id}
                  href={att.signedUrl ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  <FileText className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>Lampiran {idx + 1}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
