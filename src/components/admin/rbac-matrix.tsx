"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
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

export function RbacMatrix({
  roles,
  permissions,
  rolePermissions,
  users,
  userRoles,
}: RbacMatrixProps) {
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  const hasPerm = (roleId: string, permId: string) =>
    rolePermissions.some((rp) => rp.role_id === roleId && rp.permission_id === permId);

  const hasUserRole = (userId: string, roleId: string) =>
    userRoles.some((ur) => ur.user_id === userId && ur.role_id === roleId);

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
      if (res.error) setFeedback(res.error);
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
    <div className="space-y-8">
      {feedback && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--status-danger)]/30 bg-[var(--status-danger-bg)] px-4 py-3 text-sm text-[var(--status-danger)]"
        >
          {feedback}
        </div>
      )}

      {/* Buat Role Baru */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">Tambah Role Baru</h2>
        <form action={handleCreateRole} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            name="name"
            required
            placeholder="Nama role (mis. sekretaris)"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
          <input
            name="description"
            placeholder="Deskripsi singkat"
            className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)]"
          />
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-semibold text-[var(--accent-primary-foreground)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Role</span>
          </button>
        </form>
      </section>

      {/* Matriks Role x Izin */}
      <section className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Matriks Role &times; Hak Akses
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Centang untuk memberikan izin. Role <code>super_admin</code> dilindungi dan tidak dapat
            dikurangi izinnya.
          </p>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3">Izin (modul.aksi)</th>
              {roles.map((role) => (
                <th key={role.id} className="px-4 py-3 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <span>{role.name}</span>
                    {!role.is_system && role.name !== "super_admin" && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRole(role.id)}
                        title={`Hapus role ${role.name}`}
                        className="text-[var(--text-muted)] hover:text-[var(--status-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {permissions.map((perm) => (
              <tr key={perm.id} className="hover:bg-[var(--bg-secondary)]/50">
                <td className="px-4 py-3">
                  <div className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                    {perm.code}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">{perm.description}</div>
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
                        onChange={(e) => handleToggle(role.id, perm.id, e.target.checked)}
                        aria-label={`${perm.code} untuk ${role.name}`}
                        className="h-4 w-4 accent-[var(--accent-primary)]"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Tetapkan Role ke Pengguna */}
      <section className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Penetapan Role Pengguna
          </h2>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3">Pengguna</th>
              {roles.map((role) => (
                <th key={role.id} className="px-4 py-3 text-center">
                  {role.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <div className="font-medium text-[var(--text-primary)]">
                    {u.full_name || u.email}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">{u.email}</div>
                </td>
                {roles.map((role) => {
                  const assigned = hasUserRole(u.id, role.id);
                  return (
                    <td key={role.id} className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={assigned}
                        disabled={isPending}
                        onChange={(e) => handleUserRoleToggle(u.id, role.id, e.target.checked)}
                        aria-label={`Role ${role.name} untuk ${u.email}`}
                        className="h-4 w-4 accent-[var(--accent-primary)]"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
