"use client";

import { useActionState } from "react";
import { updateSiteSettingsAction } from "@/app/admin/settings/actions";
import { SiteSettingsData } from "@/lib/logos/server";

export function SiteSettingsForm({ initial }: { initial: SiteSettingsData }) {
  const [state, formAction, isPending] = useActionState(updateSiteSettingsAction, null);

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
    >
      {state?.error && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-4 py-2.5 text-sm text-[var(--status-danger)]"
        >
          {state.error}
        </div>
      )}
      {state?.success && (
        <div
          role="status"
          className="rounded-lg border border-[var(--status-success)]/30 bg-[var(--status-success-bg)] px-4 py-2.5 text-sm text-[var(--status-success)]"
        >
          Identitas situs berhasil disimpan.
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
          Nama Masjid
        </label>
        <input
          name="mosque_name"
          required
          defaultValue={initial.mosque_name}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
          Tagline / Deskripsi Singkat
        </label>
        <input
          name="tagline"
          defaultValue={initial.tagline}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
          Alamat Lengkap
        </label>
        <textarea
          name="address"
          rows={2}
          defaultValue={initial.address}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
            Telepon
          </label>
          <input
            name="phone"
            defaultValue={initial.phone}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
            WhatsApp
          </label>
          <input
            name="whatsapp"
            defaultValue={initial.whatsapp}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
          Email Resmi
        </label>
        <input
          name="email"
          type="email"
          defaultValue={initial.email}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            Instagram URL
          </label>
          <input
            name="instagram"
            defaultValue={initial.social_links?.instagram ?? ""}
            placeholder="https://instagram.com/..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            YouTube URL
          </label>
          <input
            name="youtube"
            defaultValue={initial.social_links?.youtube ?? ""}
            placeholder="https://youtube.com/..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            Facebook URL
          </label>
          <input
            name="facebook"
            defaultValue={initial.social_links?.facebook ?? ""}
            placeholder="https://facebook.com/..."
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
      >
        {isPending ? "Menyimpan..." : "Simpan Pengaturan"}
      </button>
    </form>
  );
}
