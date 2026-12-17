import { adminPath, loginPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { FinanceNav } from "@/components/admin/finance-nav";
import {
  CreateModalButton,
  DeleteIconButton,
  EditModalButton,
} from "@/components/admin/icon-action-buttons";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import { PERMISSIONS, getUserPermissions } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  createDonationAccountAction,
  createDonationQrisAction,
  deleteDonationAccountAction,
  deleteDonationQrisAction,
  toggleDonationAccountAction,
  toggleDonationQrisAction,
  updateDonationAccountAction,
  updateDonationQrisAction,
} from "./actions";

export default async function FinanceDonationInfoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(loginPath());

  const perms = await getUserPermissions(user.id);
  const canView = perms.has(PERMISSIONS.FINANCE_VIEW) || perms.has(PERMISSIONS.DONATION_MANAGE);
  if (!canView) redirect(adminPath());

  const canManage =
    perms.has(PERMISSIONS.DONATION_MANAGE) || perms.has(PERMISSIONS.FINANCE_MANAGE_FUNDS);

  const [accountsRes, qrisRes] = await Promise.all([
    supabase.from("donation_accounts").select("*").order("sort_order", { ascending: true }),
    supabase.from("donation_qris").select("*").order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Keuangan Masjid</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Kelola informasi rekening bank dan gambar QRIS donasi yang tampil di landing page.
        </p>
      </div>

      <FinanceNav />

      {/* Rekening Donasi */}
      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Rekening Bank Donasi
          </h2>
          {canManage && (
            <CreateModalButton
              buttonLabel="Tambah Rekening"
              modalTitle="Tambah Rekening Donasi"
              action={createDonationAccountAction}
            >
              <input
                name="bankName"
                required
                placeholder="Nama Bank (mis. Bank Syariah Indonesia / BSI)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                name="accountNumber"
                required
                placeholder="Nomor Rekening"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                name="accountHolder"
                required
                placeholder="Atas Nama (mis. DKM Masjid Istiqlal)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                name="note"
                placeholder="Keterangan (mis. Infaq Operasional / Pembangunan)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                name="sortOrder"
                type="number"
                min={1}
                defaultValue={1}
                placeholder="Urutan"
                className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </CreateModalButton>
          )}
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {(accountsRes.data ?? []).map((acc) => (
            <div key={acc.id} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">{acc.bank_name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      acc.is_active
                        ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                        : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                    }`}
                  >
                    {acc.is_active ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-sm text-[var(--accent-primary)]">
                  {acc.account_number}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  a.n. {acc.account_holder}
                  {acc.note ? ` • ${acc.note}` : ""}
                </div>
              </div>

              {canManage && (
                <div className="flex shrink-0 items-center gap-2">
                  <form action={toggleDonationAccountAction} className="flex items-center">
                    <input type="hidden" name="id" value={acc.id} />
                    <input type="hidden" name="nextActive" value={String(!acc.is_active)} />
                    <ToggleSwitch
                      enabled={acc.is_active}
                      label={acc.is_active ? "Nonaktifkan rekening" : "Aktifkan rekening"}
                    />
                  </form>
                  <EditModalButton title="Edit Rekening Donasi" action={updateDonationAccountAction}>
                    <input type="hidden" name="id" value={acc.id} />
                    <input
                      name="bankName"
                      required
                      defaultValue={acc.bank_name}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                    />
                    <input
                      name="accountNumber"
                      required
                      defaultValue={acc.account_number}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                    />
                    <input
                      name="accountHolder"
                      required
                      defaultValue={acc.account_holder}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                    />
                    <input
                      name="note"
                      defaultValue={acc.note}
                      placeholder="Keterangan"
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                    />
                    <input
                      name="sortOrder"
                      type="number"
                      min={1}
                      defaultValue={acc.sort_order}
                      className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                    />
                  </EditModalButton>
                  <form action={deleteDonationAccountAction}>
                    <input type="hidden" name="id" value={acc.id} />
                    <DeleteIconButton label={`Hapus ${acc.bank_name}`} />
                  </form>
                </div>
              )}
            </div>
          ))}
          {(!accountsRes.data || accountsRes.data.length === 0) && (
            <p className="py-4 text-center text-xs text-[var(--text-muted)]">
              Belum ada rekening donasi.
            </p>
          )}
        </div>
      </div>

      {/* QRIS Donasi */}
      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">QRIS Donasi</h2>
          {canManage && (
            <CreateModalButton
              buttonLabel="Tambah QRIS"
              modalTitle="Tambah Gambar QRIS"
              action={createDonationQrisAction}
            >
              <input
                name="title"
                required
                placeholder="Judul QRIS (mis. QRIS Infaq Masjid)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Upload Gambar QRIS
                </label>
                <input
                  name="file"
                  type="file"
                  required
                  accept="image/png,image/jpeg,image/webp"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--accent-primary)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[var(--accent-primary-foreground)]"
                />
                <p className="mt-1.5 rounded-lg border border-[var(--status-danger)]/25 bg-[var(--status-danger-bg)] px-3 py-1.5 text-xs font-medium text-[var(--status-danger)]">
                  Maksimal ukuran file 2 MB (PNG, JPG, WebP) &bull; Rekomendasi rasio persegi (1:1).
                </p>
              </div>
              <input
                name="note"
                placeholder="Keterangan (opsional)"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </CreateModalButton>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(qrisRes.data ?? []).map((q) => (
            <div
              key={q.id}
              className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]"
            >
              <img
                src={q.image_url}
                alt={q.title}
                className="h-52 w-full bg-white object-contain p-3"
              />
              <div className="flex items-start justify-between gap-2 border-t border-[var(--border-subtle)] p-4">
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">{q.title}</div>
                  {q.note && <p className="text-xs text-[var(--text-muted)]">{q.note}</p>}
                </div>
                {canManage && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <form action={toggleDonationQrisAction} className="flex items-center">
                      <input type="hidden" name="id" value={q.id} />
                      <input type="hidden" name="nextActive" value={String(!q.is_active)} />
                      <ToggleSwitch
                        enabled={q.is_active}
                        label={q.is_active ? "Nonaktifkan QRIS" : "Aktifkan QRIS"}
                      />
                    </form>
                    <EditModalButton title="Edit QRIS" action={updateDonationQrisAction}>
                      <input type="hidden" name="id" value={q.id} />
                      <input
                        name="title"
                        required
                        defaultValue={q.title}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                          Ganti Gambar QRIS (opsional)
                        </label>
                        <img
                          src={q.image_url}
                          alt={q.title}
                          className="mb-2 h-32 w-full rounded-lg border border-[var(--border-subtle)] bg-white object-contain p-2"
                        />
                        <input
                          name="file"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <input
                        name="note"
                        defaultValue={q.note}
                        placeholder="Keterangan"
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </EditModalButton>
                    <form action={deleteDonationQrisAction}>
                      <input type="hidden" name="id" value={q.id} />
                      <DeleteIconButton label={`Hapus ${q.title}`} />
                    </form>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
