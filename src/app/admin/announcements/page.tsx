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
  createAnnouncementAction,
  deleteAnnouncementAction,
  toggleAnnouncementAction,
  updateAnnouncementAction,
} from "./actions";

const PAGE_SIZE = 5;

export default async function AdminAnnouncementsPage({
  searchParams,
  embedded = false,
}: {
  searchParams?: Promise<{ tab?: string; page?: string }>;
  embedded?: boolean;
} = {}) {
  try {
    await requirePermission(PERMISSIONS.ANNOUNCEMENTS_MANAGE);
  } catch {
    redirect(adminPath());
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const currentPage = Math.max(1, Number(resolvedParams.page ?? 1) || 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const baseHref = resolvedParams.tab
    ? `${adminPath("/settings?tab=${resolvedParams.tab}&")}`
    : `${adminPath("/announcements?")}`;

  const supabase = await createClient();
  const { data: items, count } = await supabase
    .from("announcements")
    .select("id, title, content, ticker_duration, starts_at, ends_at, is_active, created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(from, to);

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-6">
      {!embedded && (
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Pengumuman</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Kelola pengumuman singkat untuk jamaah masjid.
          </p>
        </div>
      )}

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Daftar Pengumuman</h2>
          <CreateModalButton
            buttonLabel="Tambah"
            modalTitle="Tambah Pengumuman Baru"
            action={createAnnouncementAction}
          >
            <input
              name="title"
              required
              placeholder="Judul pengumuman"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <textarea
              name="content"
              rows={3}
              required
              placeholder="Isi pengumuman..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Durasi Jalan Teks (detik)
              </label>
              <input
                name="tickerDuration"
                type="number"
                min={5}
                max={120}
                required
                placeholder="Contoh: 25"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Tanggal Mulai (opsional)
                </label>
                <CalendarInput name="startsAt" placeholder="Pilih tanggal mulai" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Tanggal Selesai (opsional)
                </label>
                <CalendarInput name="endsAt" placeholder="Pilih tanggal selesai" />
              </div>
            </div>
          </CreateModalButton>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {(items ?? []).map((item) => (
            <div key={item.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-semibold text-[var(--text-primary)]">{item.title}</h3>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        item.is_active
                          ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                          : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                      }`}
                    >
                      {item.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-[var(--text-secondary)]">
                    {item.content}
                  </p>
                  {(item.starts_at || item.ends_at) && (
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      Jadwal: {item.starts_at ?? "..."} s/d {item.ends_at ?? "..."}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <form action={toggleAnnouncementAction} className="flex items-center">
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="nextActive" value={String(!item.is_active)} />
                    <ToggleSwitch
                      enabled={item.is_active}
                      label={item.is_active ? "Matikan pengumuman" : "Aktifkan pengumuman"}
                    />
                  </form>
                  <EditModalButton title="Edit Pengumuman" action={updateAnnouncementAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Judul Pengumuman
                      </label>
                      <input
                        name="title"
                        required
                        defaultValue={item.title}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Isi Pengumuman
                      </label>
                      <textarea
                        name="content"
                        rows={3}
                        required
                        defaultValue={item.content}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Durasi Jalan Teks (detik)
                      </label>
                      <input
                        name="tickerDuration"
                        type="number"
                        min={5}
                        max={120}
                        required
                        defaultValue={item.ticker_duration ?? ""}
                        placeholder="Contoh: 25"
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                          Tanggal Mulai
                        </label>
                        <CalendarInput
                          name="startsAt"
                          defaultValue={item.starts_at ?? ""}
                          placeholder="Pilih tanggal mulai"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                          Tanggal Selesai
                        </label>
                        <CalendarInput
                          name="endsAt"
                          defaultValue={item.ends_at ?? ""}
                          placeholder="Pilih tanggal selesai"
                        />
                      </div>
                    </div>
                  </EditModalButton>
                  <form action={deleteAnnouncementAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <DeleteIconButton label={`Hapus ${item.title}`} />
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
          itemLabel="pengumuman"
        />
      </div>
    </div>
  );
}
