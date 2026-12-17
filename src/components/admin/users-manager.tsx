"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import {
  Pencil,
  Plus,
  Save,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import {
  createAdminUserAction,
  deleteAdminUserAction,
  toggleUserActiveAction,
  updateAdminUserAction,
  type UserActionResult,
} from "@/app/admin/users/actions";

export interface AdminUserItem {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  roles: string[];
  roleIds: string[];
}

interface RoleOption {
  id: string;
  name: string;
}

function formatRoleLabel(name: string): string {
  return name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function UsersManager({
  users,
  roles,
  currentUserId,
}: {
  users: AdminUserItem[];
  roles: RoleOption[];
  currentUserId: string;
}) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUserItem | null>(null);
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState<UserActionResult | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const [createState, createFormAction, isCreating] = useActionState<
    UserActionResult | null,
    FormData
  >(createAdminUserAction, null);

  const [editState, editFormAction, isUpdating] = useActionState<
    UserActionResult | null,
    FormData
  >(updateAdminUserAction, null);

  useEffect(() => {
    if (createState?.success) {
      setShowCreateModal(false);
      setFeedback({ success: createState.success });
    }
  }, [createState]);

  useEffect(() => {
    if (editState?.success) {
      setEditingUser(null);
      setFeedback({ success: editState.success });
    }
  }, [editState]);

  const trimmed = query.trim().toLowerCase();
  const filteredUsers = trimmed
    ? users.filter(
        (u) =>
          u.full_name.toLowerCase().includes(trimmed) ||
          u.email.toLowerCase().includes(trimmed) ||
          u.roles.some((r) => r.toLowerCase().includes(trimmed))
      )
    : users;

  const activeCount = users.filter((u) => u.is_active).length;
  const inactiveCount = users.length - activeCount;

  function confirmDelete() {
    if (!deletingUser) return;
    const fd = new FormData();
    fd.set("userId", deletingUser.id);
    startDeleteTransition(async () => {
      const res = await deleteAdminUserAction(fd);
      setFeedback(res);
      setDeletingUser(null);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Akun Pengurus</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Tambah, ubah, aktifkan/nonaktifkan, atau hapus akun pengurus portal admin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setShowCreateModal(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)]"
        >
          <UserPlus className="h-4 w-4" />
          <span>Tambah Pengurus</span>
        </button>
      </div>

      {feedback?.success && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-600 dark:text-emerald-300">
          <span>{feedback.success}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {feedback?.error && (
        <div className="flex items-center justify-between rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-600 dark:text-red-300">
          <span>{feedback.error}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Total Akun</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{users.length}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <Users className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Akun Aktif</p>
            <p className="mt-1 text-2xl font-bold text-[var(--accent-primary)]">{activeCount}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <UserCheck className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Nonaktif</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{inactiveCount}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-[var(--text-muted)]">
            <UserX className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Tabel Daftar Pengurus */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Daftar Akun Pengurus ({filteredUsers.length})
          </h2>

          <div className="flex w-full max-w-xs items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-1.5">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, email, atau role..."
              className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-5 py-3">Pengurus</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Terdaftar</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Aktif</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentUserId;
                return (
                  <tr key={u.id} className="hover:bg-[var(--bg-secondary)]/40">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[var(--text-primary)]">
                        {u.full_name || "Tanpa Nama"}
                        {isSelf && (
                          <span className="ml-2 rounded-full bg-[var(--accent-gold-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-gold)]">
                            Anda
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {u.roles.length > 0 ? (
                          u.roles.map((r) => (
                            <span
                              key={r}
                              className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-primary)]/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-primary)]"
                            >
                              <Shield className="h-3 w-3" />
                              {formatRoleLabel(r)}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">Belum ada role</span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[var(--text-muted)]">
                      {new Date(u.created_at).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          u.is_active
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                            : "bg-red-500/15 text-red-600 dark:text-red-300"
                        }`}
                      >
                        {u.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {isSelf ? (
                        <span className="text-xs text-[var(--text-muted)]">—</span>
                      ) : (
                        <form action={toggleUserActiveAction} className="inline-flex">
                          <input type="hidden" name="userId" value={u.id} />
                          <input type="hidden" name="isActive" value={String(u.is_active)} />
                          <ToggleSwitch
                            enabled={u.is_active}
                            label={
                              u.is_active
                                ? `Nonaktifkan akun ${u.email}`
                                : `Aktifkan akun ${u.email}`
                            }
                          />
                        </form>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFeedback(null);
                            setEditingUser(u);
                          }}
                          title={`Edit ${u.email}`}
                          aria-label={`Edit ${u.email}`}
                          className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null);
                              setDeletingUser(u);
                            }}
                            title={`Hapus ${u.email}`}
                            aria-label={`Hapus ${u.email}`}
                            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-xs text-[var(--text-muted)]">
                    Tidak ada akun pengurus yang cocok dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Tambah Pengurus */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 id="add-user-title" className="text-base font-bold text-[var(--text-primary)]">
                Tambah Akun Pengurus
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={createFormAction} className="mt-4 space-y-4">
              {createState?.error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-300">
                  {createState.error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  name="fullName"
                  required
                  minLength={2}
                  maxLength={80}
                  placeholder="Contoh: Ahmad Fauzi"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Email Pengurus
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="pengurus@masjid.org"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Kata Sandi Awal (min. 8 karakter)
                </label>
                <input
                  type="password"
                  name="password"
                  required
                  minLength={8}
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Role Awal (Opsional)
                </label>
                <select
                  name="roleId"
                  defaultValue=""
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="">— Tanpa role (atur nanti di RBAC) —</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {formatRoleLabel(r.name)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isCreating ? "Menyimpan..." : "Buat Akun"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Pengurus */}
      {editingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setEditingUser(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 id="edit-user-title" className="text-base font-bold text-[var(--text-primary)]">
                Edit Akun Pengurus
              </h2>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form key={editingUser.id} action={editFormAction} className="mt-4 space-y-4">
              <input type="hidden" name="targetUserId" value={editingUser.id} />

              {editState?.error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-300">
                  {editState.error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  name="fullName"
                  required
                  minLength={2}
                  maxLength={80}
                  defaultValue={editingUser.full_name}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Email Pengurus
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  defaultValue={editingUser.email}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Kata Sandi Baru (opsional)
                </label>
                <input
                  type="password"
                  name="password"
                  minLength={8}
                  placeholder="Kosongkan jika tidak ingin mengubah"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                  Role Pengurus
                </label>
                <select
                  name="roleId"
                  defaultValue={editingUser.roleIds[0] ?? ""}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  <option value="">— Tanpa role —</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {formatRoleLabel(r.name)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isUpdating ? "Menyimpan..." : "Simpan Perubahan"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deletingUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setDeletingUser(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-user-title" className="text-base font-bold text-[var(--text-primary)]">
              Hapus Akun Pengurus?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              Akun <strong className="text-[var(--text-primary)]">{deletingUser.email}</strong> akan
              dihapus permanen dan tidak dapat lagi mengakses portal admin.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                disabled={isDeleting}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isDeleting ? "Menghapus..." : "Hapus Akun"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
