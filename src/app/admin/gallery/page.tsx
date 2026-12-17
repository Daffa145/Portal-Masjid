import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { AdminPagination } from "@/components/admin/admin-pagination";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  CreateModalButton,
  DeleteIconButton,
  EditModalButton,
} from "@/components/admin/icon-action-buttons";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import {
  createGalleryAction,
  deleteGalleryAction,
  toggleGalleryAction,
  updateGalleryAction,
} from "./actions";

const PAGE_SIZE = 6;

export default async function AdminGalleryPage({
  searchParams,
  embedded = false,
}: {
  searchParams?: Promise<{ tab?: string; page?: string }>;
  embedded?: boolean;
} = {}) {
  try {
    await requirePermission(PERMISSIONS.GALLERY_MANAGE);
  } catch {
    redirect(adminPath());
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const currentPage = Math.max(1, Number(resolvedParams.page ?? 1) || 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const baseHref = resolvedParams.tab
    ? `${adminPath("/settings?tab=${resolvedParams.tab}&")}`
    : `${adminPath("/gallery?")}`;

  const supabase = await createClient();
  const { data: items, count } = await supabase
    .from("gallery")
    .select("id, title, image_url, caption, is_published", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-6">
      {!embedded && (
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Galeri Masjid</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Tambahkan foto kegiatan dan fasilitas masjid.
          </p>
        </div>
      )}

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Daftar Foto Galeri</h2>
          <CreateModalButton
            buttonLabel="Tambah"
            modalTitle="Tambah Foto ke Galeri"
            action={createGalleryAction}
          >
            <input
              name="title"
              required
              placeholder="Judul foto"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Upload Gambar (PNG, JPG, WebP — maks. 4 MB)
              </label>
              <input
                name="file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--accent-primary)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[var(--accent-primary-foreground)]"
              />
            </div>
            <input
              name="imageUrl"
              type="url"
              placeholder="Atau tempel URL gambar (opsional jika upload file)"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <input
              name="caption"
              placeholder="Keterangan foto (opsional)"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
          </CreateModalButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(items ?? []).map((item) => (
          <div
            key={item.id}
            className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
          >
            <img src={item.image_url} alt={item.title} className="h-44 w-full object-cover" />
            <div className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
                  {item.caption && (
                    <p className="text-xs text-[var(--text-muted)]">{item.caption}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <form action={toggleGalleryAction} className="flex items-center">
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="nextPublished" value={String(!item.is_published)} />
                    <ToggleSwitch
                      enabled={item.is_published}
                      label={item.is_published ? "Sembunyikan foto" : "Tampilkan foto"}
                    />
                  </form>
                  <EditModalButton title="Edit Foto Galeri" action={updateGalleryAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Judul Foto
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
                        Ganti Gambar (opsional, maks. 4 MB)
                      </label>
                      <input
                        name="file"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--accent-primary)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[var(--accent-primary-foreground)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        URL Gambar
                      </label>
                      <input
                        name="imageUrl"
                        type="url"
                        required
                        defaultValue={item.image_url}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Keterangan
                      </label>
                      <input
                        name="caption"
                        defaultValue={item.caption}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                  </EditModalButton>
                  <form action={deleteGalleryAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <DeleteIconButton label={`Hapus ${item.title}`} />
                  </form>
                </div>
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
          itemLabel="foto"
        />
      </div>
    </div>
  );
}
