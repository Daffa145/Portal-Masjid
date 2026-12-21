"use client";

import { Fragment, useMemo, useState, useTransition } from "react";
import {
  ChevronDown,
  KeyRound,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  assignUserRoleAction,
  createRoleAction,
  deleteRoleAction,
  toggleRolePermissionAction,
} from "@/app/admin/rbac/actions";

interface RoleItem {
  id: string;
  name: string;
  description: string;
  is_system: boolean;
}

interface PermissionItem {
  id: string;
  code: string;
  module: string;
  description: string;
}

interface RolePermissionItem {
  role_id: string;
  permission_id: string;
}

interface UserProfileItem {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
}

interface UserRoleItem {
  user_id: string;
  role_id: string;
}

interface RbacMatrixProps {
  roles: RoleItem[];
  permissions: PermissionItem[];
  rolePermissions: RolePermissionItem[];
  users: UserProfileItem[];
  userRoles: UserRoleItem[];
}

const MODULE_LABELS: Record<string, string> = {
  finance: "Keuangan & Kas",
  donation: "Info Donasi & QRIS",
  posts: "Berita & Artikel",
  announcements: "Pengumuman",
  events: "Kegiatan & Kajian",
  gallery: "Galeri Masjid",
  doa: "Doa & Dzikir",
  prayer: "Jadwal Imam & Khatib",
  settings: "Pengaturan Situs & Profil",
  theme: "Tema & Warna",
  logos: "Logo & Visual",
  rbac: "Role & Hak Akses",
};

function formatRoleLabel(name: string): string {
  return name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function RbacMatrix({
  roles,
  permissions,
  rolePermissions,
  users,
  userRoles,
}: RbacMatrixProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"matrix" | "users">("matrix");
  const [permQuery, setPermQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [rolesExpanded, setRolesExpanded] = useState(false);

  const hasPerm = (roleId: string, permId: string) =>
    rolePermissions.some((rp) => rp.role_id === roleId && rp.permission_id === permId);

  const hasUserRole = (userId: string, roleId: string) =>
    userRoles.some((ur) => ur.user_id === userId && ur.role_id === roleId);

  const modules = useMemo(() => {
    const set = new Set<string>();
    for (const p of permissions) {
      set.add(p.module || p.code.split(".")[0] || "lainnya");
    }
    return Array.from(set).sort();
  }, [permissions]);

  const groupedPermissions = useMemo(() => {
    const q = permQuery.trim().toLowerCase();
    const groups = new Map<string, PermissionItem[]>();

    for (const perm of permissions) {
      const mod = perm.module || perm.code.split(".")[0] || "lainnya";
      if (selectedModule !== "all" && mod !== selectedModule) continue;
      if (
        q &&
        !perm.code.toLowerCase().includes(q) &&
        !perm.description.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = groups.get(mod) ?? [];
      list.push(perm);
      groups.set(mod, list);
    }

    return Array.from(groups.entries());
  }, [permissions, permQuery, selectedModule]);

  const handleToggle = (roleId: string, permissionId: string, enabled: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleRolePermissionAction({ roleId, permissionId, enabled });
      if (res.error) setFeedback(res.error);
    });
  };

  const handleCreateRole = (formData: FormData) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await createRoleAction(formData);
      if (res.error) {
        setFeedback(res.error);
      } else {
        setShowCreateModal(false);
      }
    });
  };

  const handleDeleteRole = (roleId: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteRoleAction(roleId);
      if (res.error) setFeedback(res.error);
    });
  };

  const handleUserRoleToggle = (targetUserId: string, roleId: string, assign: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await assignUserRoleAction({ targetUserId, roleId, assign });
      if (res.error) setFeedback(res.error);
    });
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger)]"
        >
          {feedback}
        </div>
      )}

      {/* Ringkasan Statistik RBAC */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Total Role</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{roles.length}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <ShieldCheck className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Total Hak Akses</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
              {permissions.length}
            </p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <KeyRound className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Pengurus Terdaftar</p>
            <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{users.length}</p>
          </div>
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
            <Users className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Daftar Role & Tombol Tambah (Dropdown + Vertical Scroll) */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs">
        <div
          className={`flex flex-wrap items-center justify-between gap-3 ${
            rolesExpanded ? "border-b border-[var(--border-subtle)] pb-4" : ""
          }`}
        >
          <button
            type="button"
            onClick={() => setRolesExpanded((prev) => !prev)}
            aria-expanded={rolesExpanded}
            className="group flex flex-1 items-center gap-3 text-left"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] transition group-hover:border-[var(--accent-primary)] group-hover:text-[var(--accent-primary)]">
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  rolesExpanded ? "rotate-180" : ""
                }`}
              />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Daftar Role Pengurus
                </h2>
                <span className="rounded-full bg-[var(--accent-primary)]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                  {roles.length} Role
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Klik header ini untuk melihat atau menyembunyikan daftar role pengurus.
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] transition hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Role</span>
          </button>
        </div>

        {rolesExpanded && (
          <div className="mt-4 max-h-64 overflow-y-auto pr-1">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {roles.map((role) => {
                const count = rolePermissions.filter((rp) => rp.role_id === role.id).length;
                const isProtected = role.is_system || role.name === "super_admin";
                return (
                  <div
                    key={role.id}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            {formatRoleLabel(role.name)}
                          </span>
                          {role.name === "super_admin" && (
                            <Lock className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {role.description || "Tidak ada deskripsi"}
                        </p>
                      </div>
                      {!isProtected && (
                        <button
                          type="button"
                          onClick={() => handleDeleteRole(role.id)}
                          title={`Hapus role ${role.name}`}
                          className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px]">
                      <span className="font-medium text-[var(--accent-primary)]">
                        {count} izin aktif
                      </span>
                      <span className="rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[var(--text-muted)]">
                        {role.name === "super_admin" ? "Sistem" : "Kustom"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Tab Navigasi Utama: Matriks Izin vs Role Pengguna */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("matrix")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "matrix"
              ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
              : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <KeyRound className="h-4 w-4" />
          <span>Matriks Role &times; Hak Akses</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "users"
              ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
              : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <UserCheck className="h-4 w-4" />
          <span>Penetapan Role Pengguna ({users.length})</span>
        </button>
      </div>

      {/* Tab 1: Matriks Role x Hak Akses */}
      {activeTab === "matrix" && (
        <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs">
          <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Pengaturan Izin per Modul
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Centang kotak di bawah setiap role untuk memberikan hak akses. Role{" "}
                <strong className="text-[var(--text-primary)]">Super Admin</strong> otomatis
                memiliki seluruh izin.
              </p>
            </div>

            <div className="flex w-full max-w-xs items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-1.5">
              <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              <input
                type="text"
                value={permQuery}
                onChange={(e) => setPermQuery(e.target.value)}
                placeholder="Cari izin atau modul..."
                className="w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              {permQuery && (
                <button
                  type="button"
                  onClick={() => setPermQuery("")}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Modul */}
          <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 px-5 py-3">
            <button
              type="button"
              onClick={() => setSelectedModule("all")}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                selectedModule === "all"
                  ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Semua Modul
            </button>
            {modules.map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setSelectedModule(mod)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedModule === mod
                    ? "bg-[var(--accent-primary)] text-[var(--accent-primary-foreground)]"
                    : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {MODULE_LABELS[mod] ?? formatRoleLabel(mod)}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="min-w-[260px] px-5 py-3">Hak Akses &amp; Deskripsi</th>
                  {roles.map((role) => (
                    <th key={role.id} className="whitespace-nowrap px-4 py-3 text-center">
                      {formatRoleLabel(role.name)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {groupedPermissions.map(([mod, perms]) => (
                  <Fragment key={mod}>
                    <tr className="bg-[var(--bg-secondary)]/60">
                      <td
                        colSpan={roles.length + 1}
                        className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-gold)]"
                      >
                        {MODULE_LABELS[mod] ?? formatRoleLabel(mod)}
                      </td>
                    </tr>
                    {perms.map((perm) => (
                      <tr key={perm.id} className="hover:bg-[var(--bg-secondary)]/40">
                        <td className="px-5 py-3">
                          <div className="text-sm font-medium text-[var(--text-primary)]">
                            {perm.description || perm.code}
                          </div>
                          <span className="mt-0.5 inline-block rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                            {perm.code}
                          </span>
                        </td>
                        {roles.map((role) => {
                          const checked = hasPerm(role.id, perm.id);
                          const isSuperAdmin = role.name === "super_admin";
                          return (
                            <td key={role.id} className="px-4 py-3 text-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={isPending || isSuperAdmin}
                                onChange={(e) =>
                                  handleToggle(role.id, perm.id, e.target.checked)
                                }
                                aria-label={`${perm.code} untuk ${role.name}`}
                                className="h-4 w-4 cursor-pointer accent-[var(--accent-primary)] disabled:cursor-not-allowed"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </Fragment>
                ))}
                {groupedPermissions.length === 0 && (
                  <tr>
                    <td
                      colSpan={roles.length + 1}
                      className="px-5 py-8 text-center text-sm text-[var(--text-muted)]"
                    >
                      Tidak ada izin yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 2: Penetapan Role Pengguna */}
      {activeTab === "users" && (
        <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs">
          <div className="border-b border-[var(--border-subtle)] px-5 py-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Penetapan Role Pengguna
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Atur role yang dimiliki setiap akun pengurus terdaftar.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="min-w-[240px] px-5 py-3">Pengguna</th>
                  {roles.map((role) => (
                    <th key={role.id} className="whitespace-nowrap px-4 py-3 text-center">
                      {formatRoleLabel(role.name)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {users.map((u) => {
                  const displayName = u.full_name || u.email;
                  return (
                    <tr key={u.id} className="hover:bg-[var(--bg-secondary)]/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)]/15 text-xs font-bold text-[var(--accent-primary)]">
                            {displayName.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <div className="font-medium text-[var(--text-primary)]">
                              {displayName}
                            </div>
                            <div className="text-xs text-[var(--text-muted)]">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      {roles.map((role) => {
                        const assigned = hasUserRole(u.id, role.id);
                        return (
                          <td key={role.id} className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={assigned}
                              disabled={isPending}
                              onChange={(e) =>
                                handleUserRoleToggle(u.id, role.id, e.target.checked)
                              }
                              aria-label={`Role ${role.name} untuk ${u.email}`}
                              className="h-4 w-4 cursor-pointer accent-[var(--accent-primary)]"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan={roles.length + 1}
                      className="px-5 py-8 text-center text-sm text-[var(--text-muted)]"
                    >
                      Belum ada pengguna terdaftar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal Tambah Role Baru */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShowCreateModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Role Baru"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Tambah Role Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={handleCreateRole} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Nama Role
                </label>
                <input
                  name="name"
                  required
                  placeholder="Contoh: sekretaris"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Deskripsi Singkat
                </label>
                <input
                  name="description"
                  placeholder="Contoh: Mengelola surat, pengumuman, dan jadwal kajian"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isPending ? "Menyimpan..." : "Buat Role"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
