"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export interface UserActionResult {
  error?: string;
  success?: string;
}

export async function createAdminUserAction(
  _prev: UserActionResult | null,
  formData: FormData
): Promise<UserActionResult> {
  const { userId, permissions } = await requirePermission(PERMISSIONS.USERS_MANAGE);

  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const roleId = String(formData.get("roleId") ?? "").trim();

  if (fullName.length < 2 || fullName.length > 80) {
    return { error: "Nama lengkap harus diisi (2–80 karakter)." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Format email tidak valid." };
  }
  if (password.length < 8) {
    return { error: "Kata sandi minimal 8 karakter." };
  }

  const supabase = await createClient();

  if (roleId) {
    const { data: role } = await supabase
      .from("roles")
      .select("id, name")
      .eq("id", roleId)
      .single();

    if (!role) {
      return { error: "Role yang dipilih tidak ditemukan." };
    }
    if (role.name === "super_admin" && !permissions.has(PERMISSIONS.RBAC_MANAGE)) {
      return { error: "Hanya pemegang izin RBAC yang dapat menetapkan role Super Admin." };
    }
  }

  const admin = createAdminClient();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createError || !created.user) {
    return { error: createError?.message ?? "Gagal membuat akun pengurus." };
  }

  // Pastikan full_name tersimpan di profiles
  await admin
    .from("profiles")
    .upsert(
      {
        id: created.user.id,
        full_name: fullName,
        email,
        is_active: true,
      },
      { onConflict: "id" }
    );

  if (roleId) {
    await admin.from("user_roles").insert({
      user_id: created.user.id,
      role_id: roleId,
      assigned_by: userId,
    });
  }

  await logActivity({
    actorId: userId,
    action: "users.created",
    targetType: "profiles",
    targetId: created.user.id,
    metadata: { email, fullName, roleId: roleId || null },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin/rbac");

  return { success: `Akun pengurus ${email} berhasil dibuat.` };
}

export async function toggleUserActiveAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const targetUserId = String(formData.get("userId") ?? "").trim();
  const currentActive = formData.get("isActive") === "true";
  const nextActive = !currentActive;

  if (!targetUserId) return;
  if (targetUserId === userId && !nextActive) {
    return;
  }

  const supabase = await createClient();

  if (!nextActive) {
    // Cegah menonaktifkan super_admin aktif terakhir
    const { data: superRole } = await supabase
      .from("roles")
      .select("id")
      .eq("name", "super_admin")
      .single();

    if (superRole) {
      const { data: holders } = await supabase
        .from("user_roles")
        .select("user_id, profiles!inner(is_active)")
        .eq("role_id", superRole.id);

      const activeSuperHolders = (holders ?? []).filter(
        (h) => (h.profiles as unknown as { is_active?: boolean } | null)?.is_active === true
      );

      const disablingLastSuper =
        activeSuperHolders.length <= 1 &&
        activeSuperHolders.some((h) => h.user_id === targetUserId);

      if (disablingLastSuper) {
        return;
      }
    }
  }

  await supabase
    .from("profiles")
    .update({ is_active: nextActive, updated_at: new Date().toISOString() })
    .eq("id", targetUserId);

  await logActivity({
    actorId: userId,
    action: nextActive ? "users.activated" : "users.deactivated",
    targetType: "profiles",
    targetId: targetUserId,
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin/rbac");
}
