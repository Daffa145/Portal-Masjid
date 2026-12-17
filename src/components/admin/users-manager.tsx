"use client";

import { useActionState, useEffect, useState } from "react";
import { Plus, Shield, UserCheck, UserPlus, Users, UserX, X } from "lucide-react";
import { ToggleSwitch } from "@/components/admin/toggle-switch";
import {
  createAdminUserAction,
  toggleUserActiveAction,
  type UserActionResult,
} from "@/app/admin/users/actions";

export interface AdminUserItem {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  roles: string[];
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
  const [showModal, setShowModal] = useState(false);
  const [state, formAction, isPending] = useActionState<UserActionResult | null, FormData>(
    createAdminUserAction,
    null
  );

  useEffect(() => {
    if (state?.success) {
      setShowModal(false);
    }
  }, [state?.success]);

  const activeCount = users.filter((u) => u.is_active).length;
  const inactiveCount = users.length - activeCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Akun Pengurus</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Buat akun pengurus baru dan kelola status aktif akun yang dapat mengakses portal admin.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)]"
        >
          <UserPlus className="h-4 w-4" />
          <span>Tambah Pengurus</span>
        </button>
      </div>

      {state?.success && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-600 dark:text-emerald-300">
          {state.success}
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
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Daftar Akun Pengurus ({users.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-5 py-3">Pengurus</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Terdaftar</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-right">Aktif / Nonaktif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {users.map((u) => {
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
                    <td className="px-5 py-3.5 text-right">
                      {isSelf ? (
                        <span className="text-xs text-[var(--text-muted)]">Akun aktif Anda</span>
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Tambah Pengurus */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShowModal(false)}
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
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={formAction} className="mt-4 space-y-4">
              {state?.error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-300">
                  {state.error}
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
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isPending ? "Menyimpan..." : "Buat Akun"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
