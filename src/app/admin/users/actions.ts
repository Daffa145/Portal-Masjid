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

async function isLastActiveSuperAdmin(
  supabase: Awaited<ReturnType<typeof createClient>>,
  targetUserId: string
): Promise<boolean> {
  const { data: superRole } = await supabase
    .from("roles")
    .select("id")
    .eq("name", "super_admin")
    .single();

  if (!superRole) return false;

  const { data: holders } = await supabase
    .from("user_roles")
    .select("user_id, profiles!inner(is_active)")
    .eq("role_id", superRole.id);

  const activeSuperHolders = (holders ?? []).filter(
    (h) => (h.profiles as unknown as { is_active?: boolean } | null)?.is_active === true
  );

  return (
    activeSuperHolders.length <= 1 &&
    activeSuperHolders.some((h) => h.user_id === targetUserId)
  );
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

export async function updateAdminUserAction(
  _prev: UserActionResult | null,
  formData: FormData
): Promise<UserActionResult> {
  const { userId, permissions } = await requirePermission(PERMISSIONS.USERS_MANAGE);

  const targetUserId = String(formData.get("targetUserId") ?? "").trim();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const roleId = String(formData.get("roleId") ?? "").trim();

  if (!targetUserId) {
    return { error: "ID pengguna tidak valid." };
  }
  if (fullName.length < 2 || fullName.length > 80) {
    return { error: "Nama lengkap harus diisi (2–80 karakter)." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Format email tidak valid." };
  }
  if (password && password.length < 8) {
    return { error: "Kata sandi baru minimal 8 karakter." };
  }

  const supabase = await createClient();
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id, email")
    .eq("id", targetUserId)
    .single();

  if (!existingProfile) {
    return { error: "Akun pengurus tidak ditemukan." };
  }

  let selectedRoleName: string | null = null;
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
    selectedRoleName = role.name;
  }

  // Jika role diubah dan target bukan lagi super_admin, cek agar tidak melepas super_admin terakhir
  if (selectedRoleName !== "super_admin" && (await isLastActiveSuperAdmin(supabase, targetUserId))) {
    return { error: "Minimal harus ada satu pengguna aktif dengan role Super Admin." };
  }

  const admin = createAdminClient();
  const authUpdates: {
    email?: string;
    password?: string;
    email_confirm?: boolean;
    user_metadata?: { full_name: string };
  } = {
    user_metadata: { full_name: fullName },
  };
  if (email !== existingProfile.email) {
    authUpdates.email = email;
    authUpdates.email_confirm = true;
  }
  if (password) {
    authUpdates.password = password;
  }

  const { error: authErr } = await admin.auth.admin.updateUserById(targetUserId, authUpdates);
  if (authErr) {
    return { error: authErr.message };
  }

  const { error: profileErr } = await admin
    .from("profiles")
    .update({
      full_name: fullName,
      email,
      updated_at: new Date().toISOString(),
    })
    .eq("id", targetUserId);

  if (profileErr) {
    return { error: profileErr.message };
  }

  // Sinkronkan role jika dipilih (atau kosongkan jika pilih tanpa role)
  if (permissions.has(PERMISSIONS.RBAC_MANAGE) || selectedRoleName !== "super_admin") {
    await admin.from("user_roles").delete().eq("user_id", targetUserId);
    if (roleId) {
      await admin.from("user_roles").insert({
        user_id: targetUserId,
        role_id: roleId,
        assigned_by: userId,
      });
    }
  }

  await logActivity({
    actorId: userId,
    action: "users.updated",
    targetType: "profiles",
    targetId: targetUserId,
    metadata: { email, fullName, passwordChanged: Boolean(password), roleId: roleId || null },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin/rbac");

  return { success: `Data pengurus ${email} berhasil diperbarui.` };
}

export async function deleteAdminUserAction(formData: FormData): Promise<UserActionResult> {
  const { userId } = await requirePermission(PERMISSIONS.USERS_MANAGE);
  const targetUserId = String(formData.get("userId") ?? "").trim();

  if (!targetUserId) {
    return { error: "ID pengguna tidak valid." };
  }
  if (targetUserId === userId) {
    return { error: "Anda tidak dapat menghapus akun yang sedang digunakan." };
  }

  const supabase = await createClient();
  if (await isLastActiveSuperAdmin(supabase, targetUserId)) {
    return { error: "Akun Super Admin aktif terakhir tidak dapat dihapus." };
  }

  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", targetUserId)
    .single();

  const admin = createAdminClient();
  const { error: deleteErr } = await admin.auth.admin.deleteUser(targetUserId);
  if (deleteErr) {
    return { error: deleteErr.message };
  }

  await logActivity({
    actorId: userId,
    action: "users.deleted",
    targetType: "profiles",
    targetId: targetUserId,
    metadata: { email: targetProfile?.email ?? null },
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin/rbac");

  return { success: `Akun pengurus ${targetProfile?.email ?? ""} berhasil dihapus.` };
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

  if (!nextActive && (await isLastActiveSuperAdmin(supabase, targetUserId))) {
    return;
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
