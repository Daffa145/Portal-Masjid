import { describe, expect, it } from "vitest";
import {
  buildAdminPath,
  isValidPathSlug,
  matchSecretPath,
  resolvePathConfig,
  sanitizeRedirectPath,
} from "@/lib/paths";

describe("Helper path rahasia (src/lib/paths.ts)", () => {
  it("memvalidasi format slug yang aman dan menolak kata dicadangkan", () => {
    expect(isValidPathSlug("k7x2-panel-9f3a")).toBe(true);
    expect(isValidPathSlug("masuk-b81c")).toBe(true);
    expect(isValidPathSlug("pendek")).toBe(false);
    expect(isValidPathSlug("Admin-1234")).toBe(false);
    expect(isValidPathSlug("admin")).toBe(false);
    expect(isValidPathSlug("wp-admin")).toBe(false);
    expect(isValidPathSlug("dashboard")).toBe(false);
  });

  it("fail-closed di production jika env kosong, tidak valid, atau sama", () => {
    expect(
      resolvePathConfig({ NODE_ENV: "production" }).valid
    ).toBe(false);

    expect(
      resolvePathConfig({
        NODE_ENV: "production",
        ADMIN_PATH_SLUG: "k7x2-panel-9f3a",
        LOGIN_PATH_SLUG: "k7x2-panel-9f3a",
      }).valid
    ).toBe(false);

    const ok = resolvePathConfig({
      NODE_ENV: "production",
      ADMIN_PATH_SLUG: "k7x2-panel-9f3a",
      LOGIN_PATH_SLUG: "masuk-b81c",
    });
    expect(ok).toEqual({
      valid: true,
      adminSlug: "k7x2-panel-9f3a",
      loginSlug: "masuk-b81c",
    });
  });

  it("mencocokkan prefix path rahasia secara presisi", () => {
    expect(matchSecretPath("/k7x2-panel-9f3a", "k7x2-panel-9f3a")).toEqual({
      matched: true,
      rest: "",
    });
    expect(matchSecretPath("/k7x2-panel-9f3a/keuangan", "k7x2-panel-9f3a")).toEqual({
      matched: true,
      rest: "/keuangan",
    });
    expect(matchSecretPath("/k7x2-panel-9f3a-lain", "k7x2-panel-9f3a").matched).toBe(false);
  });

  it("membangun path admin dan menyaring redirect eksternal", () => {
    expect(buildAdminPath("k7x2-panel-9f3a")).toBe("/k7x2-panel-9f3a");
    expect(buildAdminPath("k7x2-panel-9f3a", "/keuangan")).toBe("/k7x2-panel-9f3a/keuangan");

    expect(sanitizeRedirectPath("/k7x2-panel-9f3a/keuangan", "/fallback")).toBe(
      "/k7x2-panel-9f3a/keuangan"
    );
    expect(sanitizeRedirectPath("https://evil.com", "/fallback")).toBe("/fallback");
    expect(sanitizeRedirectPath("//evil.com", "/fallback")).toBe("/fallback");
    expect(sanitizeRedirectPath("/\\evil.com", "/fallback")).toBe("/fallback");
  });
});
