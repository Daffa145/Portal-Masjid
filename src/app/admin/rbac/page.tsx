import { adminPath } from "@/lib/paths";
import { redirect } from "next/navigation";
import { RbacMatrix } from "@/components/admin/rbac-matrix";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export default async function AdminRbacPage() {
  try {
    await requirePermission(PERMISSIONS.RBAC_MANAGE);
  } catch {
    redirect(adminPath());
  }

  const supabase = await createClient();
  const [rolesRes, permsRes, rpRes, usersRes, urRes] = await Promise.all([
    supabase.from("roles").select("id, name, description, is_system").order("name"),
    supabase.from("permissions").select("id, code, module, description").order("code"),
    supabase.from("role_permissions").select("role_id, permission_id"),
    supabase.from("profiles").select("id, email, full_name, is_active").order("email"),
    supabase.from("user_roles").select("user_id, role_id"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Manajemen Role &amp; Hak Akses
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Atur role, matriks izin per modul, dan penetapan role ke pengurus.
        </p>
      </div>

      <RbacMatrix
        roles={rolesRes.data ?? []}
        permissions={permsRes.data ?? []}
        rolePermissions={rpRes.data ?? []}
        users={usersRes.data ?? []}
        userRoles={urRes.data ?? []}
      />
    </div>
  );
}
