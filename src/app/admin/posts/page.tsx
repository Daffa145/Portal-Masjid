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
  createPostAction,
  deletePostAction,
  togglePublishPostAction,
  toggleWelcomeModalPostAction,
  updatePostAction,
} from "./actions";

const PAGE_SIZE = 5;

export default async function AdminPostsPage({
  searchParams,
  embedded = false,
}: {
  searchParams?: Promise<{ tab?: string; page?: string }>;
  embedded?: boolean;
} = {}) {
  let permissions: Set<string>;
  try {
    const auth = await requirePermission(PERMISSIONS.POSTS_CREATE);
    permissions = auth.permissions;
  } catch {
    redirect(adminPath());
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const currentPage = Math.max(1, Number(resolvedParams.page ?? 1) || 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const baseHref = resolvedParams.tab ? `${adminPath("/settings?tab=${resolvedParams.tab}&")}` : `${adminPath("/posts?")}`;

  const canPublish = permissions.has(PERMISSIONS.POSTS_PUBLISH);
  const supabase = await createClient();
  const { data: posts, count } = await supabase
    .from("posts")
    .select("id, title, slug, category, excerpt, content, cover_url, status, is_welcome_modal, created_at", {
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
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Berita &amp; Artikel</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Buat draf berita masjid. Hanya role dengan izin <code>posts.publish</code> yang dapat
            menerbitkan.
          </p>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Daftar Berita &amp; Artikel
          </h2>
          <CreateModalButton
            buttonLabel="Tambah"
            modalTitle="Tulis Berita Baru"
            action={createPostAction}
          >
            <input
              name="title"
              required
              placeholder="Judul berita atau artikel"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Jenis Konten
              </label>
              <select
                name="category"
                defaultValue="artikel"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="artikel">Artikel</option>
                <option value="berita">Berita</option>
              </select>
            </div>
            <input
              name="excerpt"
              placeholder="Ringkasan singkat (opsional)"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <textarea
              name="content"
              rows={4}
              required
              placeholder="Isi berita atau artikel..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Gambar Cover (opsional)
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
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]">
              <input
                type="checkbox"
                name="isWelcomeModal"
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <span>Tampilkan sebagai Welcome Modal di landing page</span>
            </label>
          </CreateModalButton>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3">Judul</th>
              <th className="px-6 py-3">Jenis</th>
              <th className="px-4 py-3">Tampil di Portal</th>
              <th className="px-4 py-3">Poster</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {(posts ?? []).map((post) => (
              <tr key={post.id}>
                <td className="px-4 py-3">
                  <div className="font-medium text-[var(--text-primary)]">{post.title}</div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      post.category === "berita"
                        ? "bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]"
                        : "bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]"
                    }`}
                  >
                    {post.category === "berita" ? "Berita" : "Artikel"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {canPublish ? (
                      <form action={togglePublishPostAction} className="flex items-center">
                        <input type="hidden" name="id" value={post.id} />
                        <input
                          type="hidden"
                          name="nextStatus"
                          value={post.status === "published" ? "draft" : "published"}
                        />
                        <ToggleSwitch
                          enabled={post.status === "published"}
                          label={post.status === "published" ? "Tarik ke draf" : "Terbitkan berita"}
                        />
                      </form>
                    ) : null}
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        post.status === "published"
                          ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                          : "bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {post.status === "published" ? "Terbit" : "Draf"}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {canPublish ? (
                      <form action={toggleWelcomeModalPostAction} className="flex items-center">
                        <input type="hidden" name="id" value={post.id} />
                        <input
                          type="hidden"
                          name="nextWelcome"
                          value={String(!post.is_welcome_modal)}
                        />
                        <ToggleSwitch
                          enabled={Boolean(post.is_welcome_modal)}
                          label={
                            post.is_welcome_modal
                              ? "Nonaktifkan Welcome Modal"
                              : "Jadikan Welcome Modal"
                          }
                        />
                      </form>
                    ) : null}
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        post.is_welcome_modal
                          ? "bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]"
                          : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                      }`}
                    >
                      {post.is_welcome_modal ? "Tampil" : "Tidak"}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  {canPublish ? (
                    <div className="inline-flex items-center gap-2">
                      <EditModalButton title="Edit Berita" action={updatePostAction}>
                        <input type="hidden" name="id" value={post.id} />
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            Judul
                          </label>
                          <input
                            name="title"
                            required
                            defaultValue={post.title}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            Jenis Konten
                          </label>
                          <select
                            name="category"
                            defaultValue={post.category ?? "artikel"}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                          >
                            <option value="artikel">Artikel</option>
                            <option value="berita">Berita</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            Ringkasan
                          </label>
                          <input
                            name="excerpt"
                            defaultValue={post.excerpt}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            Isi Berita
                          </label>
                          <textarea
                            name="content"
                            rows={4}
                            required
                            defaultValue={post.content}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                            Ganti Gambar Cover (opsional)
                          </label>
                          {post.cover_url && (
                            <img
                              src={post.cover_url}
                              alt={post.title}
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
                        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]">
                          <input
                            type="checkbox"
                            name="isWelcomeModal"
                            defaultChecked={Boolean(post.is_welcome_modal)}
                            className="h-4 w-4 accent-[var(--accent-primary)]"
                          />
                          <span>Tampilkan sebagai Welcome Modal di landing page</span>
                        </label>
                      </EditModalButton>
                      <form action={deletePostAction}>
                        <input type="hidden" name="id" value={post.id} />
                        <DeleteIconButton label={`Hapus ${post.title}`} />
                      </form>
                    </div>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">Menunggu terbit</span>
                  )}
                </td>
              </tr>
            ))}
            {(!posts || posts.length === 0) && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-sm text-[var(--text-muted)]">
                  Belum ada berita atau artikel.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="px-5 pb-4">
          <AdminPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={totalCount}
            from={from}
            to={to}
            baseHref={baseHref}
            itemLabel="berita"
          />
        </div>
      </div>
    </div>
  );
}
