import { describe, expect, it } from "vitest";
import { assertHasPermission, PermissionError, PERMISSIONS } from "@/lib/auth/permissions";

describe("assertHasPermission", () => {
  it("meloloskan jika user memiliki izin yang dibutuhkan", () => {
    const perms = new Set([PERMISSIONS.POSTS_CREATE, PERMISSIONS.LOGOS_MANAGE]);
    expect(() => assertHasPermission(perms, PERMISSIONS.LOGOS_MANAGE)).not.toThrow();
  });

  it("melempar PermissionError 403 jika user tidak memiliki izin", () => {
    const perms = new Set([PERMISSIONS.POSTS_CREATE]);
    expect(() => assertHasPermission(perms, PERMISSIONS.POSTS_PUBLISH)).toThrow(PermissionError);
    try {
      assertHasPermission(perms, PERMISSIONS.RBAC_MANAGE);
    } catch (err) {
      expect(err).toBeInstanceOf(PermissionError);
      expect((err as PermissionError).statusCode).toBe(403);
    }
  });
});
