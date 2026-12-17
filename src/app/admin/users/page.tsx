import { redirect } from "next/navigation";
import { UsersManager, type AdminUserItem } from "@/components/admin/users-manager";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { adminPath } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";

export default async function AdminUsersPage() {
  let currentUserId = "";
  let permissions = new Set<string>();
  try {
    const auth = await requirePermission(PERMISSIONS.USERS_MANAGE);
    currentUserId = auth.userId;
    permissions = auth.permissions;
  } catch {
    redirect(adminPath());
  }

  const supabase = await createClient();
  const [profilesRes, rolesRes, userRolesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, is_active, created_at")
      .order("created_at", { ascending: false }),
    supabase.from("roles").select("id, name").order("name"),
    supabase.from("user_roles").select("user_id, role_id"),
  ]);

  const roleNameById = new Map<string, string>();
  for (const r of rolesRes.data ?? []) {
    roleNameById.set(r.id, r.name);
  }

  const rolesByUser = new Map<string, string[]>();
  const roleIdsByUser = new Map<string, string[]>();
  for (const ur of userRolesRes.data ?? []) {
    const name = roleNameById.get(ur.role_id);
    if (!name) continue;
    const list = rolesByUser.get(ur.user_id) ?? [];
    list.push(name);
    rolesByUser.set(ur.user_id, list);

    const idList = roleIdsByUser.get(ur.user_id) ?? [];
    idList.push(ur.role_id);
    roleIdsByUser.set(ur.user_id, idList);
  }

  const users: AdminUserItem[] = (profilesRes.data ?? []).map((p) => ({
    id: p.id,
    full_name: p.full_name,
    email: p.email,
    is_active: p.is_active,
    created_at: p.created_at,
    roles: rolesByUser.get(p.id) ?? [],
    roleIds: roleIdsByUser.get(p.id) ?? [],
  }));

  const assignableRoles = (rolesRes.data ?? []).filter(
    (r) => r.name !== "super_admin" || permissions.has(PERMISSIONS.RBAC_MANAGE)
  );

  return (
    <UsersManager
      users={users}
      roles={assignableRoles}
      currentUserId={currentUserId}
    />
  );
}
