import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { CalendarInput } from "@/components/admin/calendar-input";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  CreateModalButton,
  DeleteIconButton,
  EditModalButton,
} from "@/components/admin/icon-action-buttons";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import {
  createEventAction,
  deleteEventAction,
  toggleEventAction,
  updateEventAction,
} from "./actions";

const PAGE_SIZE = 4;

export default async function AdminEventsPage({
  searchParams,
  embedded = false,
}: {
  searchParams?: Promise<{ tab?: string; page?: string }>;
  embedded?: boolean;
} = {}) {
  try {
    await requirePermission(PERMISSIONS.EVENTS_MANAGE);
  } catch {
    redirect(adminPath());
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const currentPage = Math.max(1, Number(resolvedParams.page ?? 1) || 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const baseHref = resolvedParams.tab ? `${adminPath("/settings?tab=${resolvedParams.tab}&")}` : `${adminPath("/events?")}`;

  const supabase = await createClient();
  const { data: events, count } = await supabase
    .from("events")
    .select("id, title, location, starts_at, description, image_url, is_published", {
      count: "exact",
    })
    .order("starts_at", { ascending: true })
    .range(from, to);

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-6">
      {!embedded && (
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Kegiatan &amp; Kajian</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Kelola agenda kajian rutin dan kegiatan masjid.
          </p>
        </div>
      )}

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Daftar Kegiatan &amp; Kajian
          </h2>
          <CreateModalButton
            buttonLabel="Tambah"
            modalTitle="Tambah Kegiatan / Kajian"
            action={createEventAction}
          >
            <input
              name="title"
              required
              placeholder="Nama kegiatan / kajian"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <input
              name="location"
              placeholder="Lokasi (mis. Ruang Utama Masjid)"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <CalendarInput
              name="startsAt"
              required
              includeTime
              placeholder="Pilih tanggal & jam kegiatan"
            />
            <textarea
              name="description"
              rows={3}
              placeholder="Keterangan singkat kegiatan..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Gambar Kegiatan (opsional)
              </label>
              <input
                name="file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--accent-primary)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[var(--accent-primary-foreground)]"
              />
              <p className="mt-1.5 rounded-lg border border-[var(--status-danger)]/25 bg-[var(--status-danger-bg)] px-3 py-1.5 text-xs font-medium text-[var(--status-danger)]">
                Maksimal ukuran file 2 MB (PNG, JPG, WebP) &bull; Rekomendasi ukuran: 1200 &times; 675 px (rasio 16:9).
              </p>
            </div>
          </CreateModalButton>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {(events ?? []).map((ev) => (
            <div key={ev.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-semibold text-[var(--text-primary)]">{ev.title}</h3>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        ev.is_published
                          ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                          : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                      }`}
                    >
                      {ev.is_published ? "Tampil" : "Disembunyikan"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {new Date(ev.starts_at).toLocaleString("id-ID")} &bull; {ev.location || "Masjid"}
                  </p>
                  {ev.description && (
                    <p className="mt-1.5 line-clamp-1 text-sm text-[var(--text-secondary)]">
                      {ev.description}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <form action={toggleEventAction} className="flex items-center">
                    <input type="hidden" name="id" value={ev.id} />
                    <input type="hidden" name="nextPublished" value={String(!ev.is_published)} />
                    <ToggleSwitch
                      enabled={ev.is_published}
                      label={ev.is_published ? "Sembunyikan kegiatan" : "Tampilkan kegiatan"}
                    />
                  </form>
                  <EditModalButton title="Edit Kegiatan" action={updateEventAction}>
                    <input type="hidden" name="id" value={ev.id} />
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Nama Kegiatan
                      </label>
                      <input
                        name="title"
                        required
                        defaultValue={ev.title}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Lokasi
                      </label>
                      <input
                        name="location"
                        defaultValue={ev.location}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Waktu Mulai
                      </label>
                      <CalendarInput
                        name="startsAt"
                        required
                        includeTime
                        defaultValue={new Date(ev.starts_at).toISOString().slice(0, 16)}
                        placeholder="Pilih tanggal & jam kegiatan"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Keterangan
                      </label>
                      <textarea
                        name="description"
                        rows={3}
                        defaultValue={ev.description}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Ganti Gambar Kegiatan (opsional)
                      </label>
                      {ev.image_url && (
                        <img
                          src={ev.image_url}
                          alt={ev.title}
                          className="mb-2 h-32 w-full rounded-lg border border-[var(--border-subtle)] object-cover"
                        />
                      )}
                      <input
                        name="file"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--accent-primary)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[var(--accent-primary-foreground)]"
                      />
                      <p className="mt-1.5 rounded-lg border border-[var(--status-danger)]/25 bg-[var(--status-danger-bg)] px-3 py-1.5 text-xs font-medium text-[var(--status-danger)]">
                        Maksimal ukuran file 2 MB (PNG, JPG, WebP) &bull; Rekomendasi ukuran: 1200 &times; 675 px (rasio 16:9).
                      </p>
                    </div>
                  </EditModalButton>
                  <form action={deleteEventAction}>
                    <input type="hidden" name="id" value={ev.id} />
                    <DeleteIconButton label={`Hapus ${ev.title}`} />
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>

        <AdminPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          from={from}
          to={to}
          baseHref={baseHref}
          itemLabel="kegiatan"
        />
      </div>
    </div>
  );
}
