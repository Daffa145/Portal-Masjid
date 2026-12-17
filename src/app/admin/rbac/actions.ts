"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function toggleRolePermissionAction(params: {
  roleId: string;
  permissionId: string;
  enabled: boolean;
}): Promise<{ error?: string }> {
  const { userId } = await requirePermission(PERMISSIONS.RBAC_MANAGE);
  const supabase = await createClient();

  const { data: role } = await supabase
    .from("roles")
    .select("name, is_system")
    .eq("id", params.roleId)
    .single();

  if (!role) return { error: "Role tidak ditemukan." };
  if (role.name === "super_admin" && !params.enabled) {
    return { error: "Izin pada role super_admin tidak dapat dikurangi." };
  }

  if (params.enabled) {
    const { error } = await supabase
      .from("role_permissions")
      .insert({ role_id: params.roleId, permission_id: params.permissionId });
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase
      .from("role_permissions")
      .delete()
      .eq("role_id", params.roleId)
      .eq("permission_id", params.permissionId);
    if (error) return { error: error.message };
  }

  await logActivity({
    actorId: userId,
    action: params.enabled ? "rbac.permission_granted" : "rbac.permission_revoked",
    targetType: "role",
    targetId: params.roleId,
    metadata: { permissionId: params.permissionId, roleName: role.name },
  });

  revalidatePath("/admin/rbac");
  return {};
}

export async function createRoleAction(formData: FormData): Promise<{ error?: string }> {
  const { userId } = await requirePermission(PERMISSIONS.RBAC_MANAGE);
  const name = String(formData.get("name") ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_");
  const description = String(formData.get("description") ?? "").trim();

  if (!name) return { error: "Nama role wajib diisi." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("roles")
    .insert({ name, description, is_system: false })
    .select("id")
    .single();

  if (error) return { error: error.message };

  await logActivity({
    actorId: userId,
    action: "rbac.role_created",
    targetType: "role",
    targetId: data.id,
    metadata: { name, description },
  });

  revalidatePath("/admin/rbac");
  return {};
}

export async function deleteRoleAction(roleId: string): Promise<{ error?: string }> {
  const { userId } = await requirePermission(PERMISSIONS.RBAC_MANAGE);
  const supabase = await createClient();

  const { data: role } = await supabase
    .from("roles")
    .select("name, is_system")
    .eq("id", roleId)
    .single();

  if (!role) return { error: "Role tidak ditemukan." };
  if (role.name === "super_admin" || role.is_system) {
    return { error: "Role sistem super_admin tidak dapat dihapus." };
  }

  const { error } = await supabase.from("roles").delete().eq("id", roleId);
  if (error) return { error: error.message };

  await logActivity({
    actorId: userId,
    action: "rbac.role_deleted",
    targetType: "role",
    targetId: roleId,
    metadata: { name: role.name },
  });

  revalidatePath("/admin/rbac");
  return {};
}

export async function assignUserRoleAction(params: {
  targetUserId: string;
  roleId: string;
  assign: boolean;
}): Promise<{ error?: string }> {
  const { userId } = await requirePermission(PERMISSIONS.RBAC_MANAGE);
  const supabase = await createClient();

  if (params.assign) {
    const { error } = await supabase.from("user_roles").insert({
      user_id: params.targetUserId,
      role_id: params.roleId,
      assigned_by: userId,
    });
    if (error) return { error: error.message };
  } else {
    const { data: targetRole } = await supabase
      .from("roles")
      .select("name")
      .eq("id", params.roleId)
      .single();

    if (targetRole?.name === "super_admin") {
      const { data: holders } = await supabase
        .from("user_roles")
        .select("user_id, profiles!inner(is_active)")
        .eq("role_id", params.roleId);

      const activeHolders = (holders ?? []).filter(
        (h) => (h.profiles as unknown as { is_active?: boolean } | null)?.is_active === true
      );

      const removingLastActive =
        activeHolders.length <= 1 &&
        activeHolders.some((h) => h.user_id === params.targetUserId);

      if (removingLastActive) {
        return { error: "Minimal harus ada satu pengguna aktif dengan role super_admin." };
      }
    }

    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", params.targetUserId)
      .eq("role_id", params.roleId);
    if (error) return { error: error.message };
  }

  await logActivity({
    actorId: userId,
    action: params.assign ? "rbac.user_role_assigned" : "rbac.user_role_removed",
    targetType: "user",
    targetId: params.targetUserId,
    metadata: { roleId: params.roleId },
  });

  revalidatePath("/admin/rbac");
  return {};
}
