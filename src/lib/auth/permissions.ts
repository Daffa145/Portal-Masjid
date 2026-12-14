import { createClient } from "@/lib/supabase/server";

export const PERMISSIONS = {
  POSTS_CREATE: "posts.create",
  POSTS_PUBLISH: "posts.publish",
  ANNOUNCEMENTS_MANAGE: "announcements.manage",
  EVENTS_MANAGE: "events.manage",
  GALLERY_MANAGE: "gallery.manage",
  DONATION_MANAGE: "donation.manage",
  LOGOS_MANAGE: "logos.manage",
  SETTINGS_MANAGE: "settings.manage",
  PRAYER_MANAGE: "prayer.manage",
  USERS_MANAGE: "users.manage",
  RBAC_MANAGE: "rbac.manage",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS] | (string & {});

export class PermissionError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 403) {
    super(message);
    this.name = "PermissionError";
    this.statusCode = statusCode;
  }
}

/**
 * Pure helper untuk mengecek apakah daftar izin mencakup izin yang dibutuhkan.
 */
export function assertHasPermission(
  userPermissions: Iterable<string>,
  requiredPermission: PermissionCode
): void {
  const permSet = userPermissions instanceof Set ? userPermissions : new Set(userPermissions);
  if (!permSet.has(requiredPermission)) {
    throw new PermissionError(`Akses ditolak: membutuhkan izin '${requiredPermission}'.`, 403);
  }
}

/**
 * Mengambil seluruh kode izin aktif milik user dari database.
 */
export async function getUserPermissions(userId: string): Promise<Set<string>> {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_active")
    .eq("id", userId)
    .single();

  if (!profile?.is_active) {
    return new Set();
  }

  const { data, error } = await supabase
    .from("user_roles")
    .select("roles!inner(role_permissions!inner(permissions!inner(code)))")
    .eq("user_id", userId);

  if (error || !data) {
    return new Set();
  }

  const codes = new Set<string>();
  for (const row of data as unknown as Array<{
    roles: { role_permissions: Array<{ permissions: { code: string } }> };
  }>) {
    const rps = row.roles?.role_permissions ?? [];
    for (const rp of rps) {
      if (rp.permissions?.code) {
        codes.add(rp.permissions.code);
      }
    }
  }

  return codes;
}

/**
 * Wajib dipanggil di setiap Server Action dan Route Handler admin.
 * Memverifikasi sesi user via getUser() dan mengecek izin di server.
 */
export async function requirePermission(requiredPermission: PermissionCode): Promise<{
  userId: string;
  email: string;
  permissions: Set<string>;
}> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new PermissionError("Autentikasi diperlukan.", 401);
  }

  const permissions = await getUserPermissions(user.id);
  assertHasPermission(permissions, requiredPermission);

  return {
    userId: user.id,
    email: user.email ?? "",
    permissions,
  };
}
