import { adminPath } from "@/lib/paths";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { BoardBulkForm } from "@/components/admin/board-bulk-form";
import { DeleteIconButton, EditModalButton } from "@/components/admin/icon-action-buttons";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import {
  createBoardMemberAction,
  deleteBoardMemberAction,
  toggleBoardMemberAction,
  updateBoardMemberAction,
  updateProfilePageAction,
} from "./actions";

const PAGE_SIZE = 5;

export default async function AdminProfileAndBoardPage({
  searchParams,
  embedded = false,
}: {
  searchParams?: Promise<{ tab?: string; page?: string }>;
  embedded?: boolean;
} = {}) {
  try {
    await requirePermission(PERMISSIONS.SETTINGS_MANAGE);
  } catch {
    redirect(adminPath());
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const currentPage = Math.max(1, Number(resolvedParams.page ?? 1) || 1);
  const from = (currentPage - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const baseHref = resolvedParams.tab ? `${adminPath("/settings?tab=${resolvedParams.tab}&")}` : `${adminPath("/profile?")}`;

  const supabase = await createClient();
  const [pageRes, boardRes] = await Promise.all([
    supabase.from("pages").select("title, content").eq("slug", "profil").single(),
    supabase
      .from("board_members")
      .select("id, name, position, sort_order, is_active", { count: "exact" })
      .order("sort_order", { ascending: true })
      .range(from, to),
  ]);

  const totalCount = boardRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-8">
      {!embedded && (
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Profil Masjid &amp; Pengurus
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Kelola halaman profil/sejarah masjid serta daftar pengurus (takmir).
          </p>
        </div>
      )}

      <form
        action={updateProfilePageAction}
        className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5"
      >
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Profil &amp; Sejarah Masjid
        </h2>
        <input
          name="title"
          required
          defaultValue={pageRes.data?.title ?? "Profil & Sejarah Masjid"}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
        />
        <textarea
          name="content"
          rows={5}
          defaultValue={pageRes.data?.content ?? ""}
          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
        />
        <button
          type="submit"
          className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)]"
        >
          Simpan Profil
        </button>
      </form>

      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Struktur Pengurus</h2>
          <BoardBulkForm />
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {(boardRes.data ?? []).map((m) => (
            <div key={m.id} className="space-y-2 py-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 text-xs font-semibold text-[var(--text-secondary)]">
                    {m.sort_order}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[var(--text-primary)]">{m.name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          m.is_active
                            ? "bg-[var(--status-success-bg)] text-[var(--status-success)]"
                            : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                        }`}
                      >
                        {m.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">{m.position}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <form action={toggleBoardMemberAction} className="flex items-center">
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="nextActive" value={String(!m.is_active)} />
                    <ToggleSwitch
                      enabled={m.is_active}
                      label={m.is_active ? "Nonaktifkan pengurus" : "Aktifkan pengurus"}
                    />
                  </form>
                  <EditModalButton title="Edit Pengurus" action={updateBoardMemberAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Nama Pengurus
                      </label>
                      <input
                        name="name"
                        required
                        defaultValue={m.name}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Jabatan
                      </label>
                      <input
                        name="position"
                        required
                        defaultValue={m.position}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                        Urutan
                      </label>
                      <input
                        name="sortOrder"
                        type="number"
                        min={1}
                        defaultValue={m.sort_order}
                        className="w-24 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
                      />
                    </div>
                  </EditModalButton>
                  <form action={deleteBoardMemberAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <DeleteIconButton label={`Hapus ${m.name}`} />
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
            <span className="text-[var(--text-muted)]">
              Menampilkan {from + 1}&ndash;{Math.min(to + 1, totalCount)} dari {totalCount} pengurus
            </span>
            <nav aria-label="Pagination pengurus" className="flex items-center gap-1">
              {currentPage > 1 ? (
                <Link
                  href={`${baseHref}page=${currentPage - 1}`}
                  aria-label="Halaman sebelumnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Link>
              ) : (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50">
                  <ChevronLeft className="h-4 w-4" />
                </span>
              )}

              <span
                aria-current="page"
                className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-2.5 font-medium text-[var(--accent-primary-foreground)]"
              >
                {currentPage}
              </span>

              {currentPage < totalPages ? (
                <Link
                  href={`${baseHref}page=${currentPage + 1}`}
                  aria-label="Halaman berikutnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50">
                  <ChevronRight className="h-4 w-4" />
                </span>
              )}
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
