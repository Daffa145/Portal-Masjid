"use client";

import { useActionState, useState } from "react";
import { updateSiteSettingsAction } from "@/app/admin/settings/actions";
import { MapPicker } from "@/components/admin/map-picker";
import { SiteSettingsData } from "@/lib/logos/server";

const INPUT_CLASS =
  "w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent-primary)]";

interface SiteSettingsFormProps {
  initial: SiteSettingsData;
  logoCard?: React.ReactNode;
}

export function SiteSettingsForm({ initial, logoCard }: SiteSettingsFormProps) {
  const [state, formAction, isPending] = useActionState(updateSiteSettingsAction, null);
  const [mosqueName, setMosqueName] = useState(initial.mosque_name);
  const [address, setAddress] = useState(initial.address);

  return (
    <form action={formAction} className="space-y-6">
      {state?.error && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger)]"
        >
          {state.error}
        </div>
      )}
      {state?.success && (
        <div
          role="status"
          className="rounded-2xl border border-[var(--status-success)]/30 bg-[var(--status-success-bg)] px-4 py-3 text-sm text-[var(--status-success)]"
        >
          Identitas situs berhasil disimpan.
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {/* Kolom Kiri: Logo + Kontak Resmi + Media Sosial */}
        <div className="space-y-6">
          {logoCard}

          {/* Card 2: Kontak Resmi */}
          <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Kontak Resmi</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
                  Telepon
                </label>
                <input name="phone" defaultValue={initial.phone} className={INPUT_CLASS} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
                  WhatsApp
                </label>
                <input name="whatsapp" defaultValue={initial.whatsapp} className={INPUT_CLASS} />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
                Email Resmi
              </label>
              <input name="email" type="email" defaultValue={initial.email} className={INPUT_CLASS} />
            </div>
          </section>

          {/* Card 3: Media Sosial */}
          <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Media Sosial</h2>

            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Instagram URL
                </label>
                <input
                  name="instagram"
                  defaultValue={initial.social_links?.instagram ?? ""}
                  placeholder="https://instagram.com/..."
                  className={INPUT_CLASS}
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
                  className={INPUT_CLASS}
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
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Kolom Kanan: Identitas Masjid + Titik Lokasi Peta */}
        <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Identitas Masjid</h2>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Nama Masjid
            </label>
            <input
              name="mosque_name"
              required
              value={mosqueName}
              onChange={(e) => setMosqueName(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Tagline / Deskripsi Singkat
            </label>
            <input name="tagline" defaultValue={initial.tagline} className={INPUT_CLASS} />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
              Alamat Lengkap
            </label>
            <textarea
              name="address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Titik Lokasi di Peta
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Cari alamat atau klik/geser penanda di peta untuk menentukan koordinat masjid.
              </p>
            </div>
            <MapPicker
              initialLat={initial.latitude}
              initialLng={initial.longitude}
              onLocationFound={(info) => {
                if (info.name) setMosqueName(info.name);
                if (info.address) setAddress(info.address);
              }}
            />
          </div>
        </section>
      </div>

      {/* Tombol Simpan Perubahan di luar grid 2 kolom */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-primary-foreground)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
        >
          {isPending ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </div>
    </form>
  );
}
