import { describe, expect, it } from "vitest";
import { assertHasPermission, PermissionError } from "@/lib/auth/permissions";
import { checkLoginRateLimit, checkRateLimit, resetLoginRateLimit } from "@/lib/auth/rate-limit";
import { sanitizeSvg } from "@/lib/logos/validation";
import { sanitizeRedirectPath } from "@/lib/paths";
import {
  hasDangerousDoubleExtension,
  validateFileMagicBytes,
} from "@/lib/storage/upload-validation";

describe("Kontrol Keamanan Upload & SVG", () => {
  it("menerima file PNG, JPEG, WebP, PDF, dan SVG yang valid", () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const webp = Buffer.from("RIFF\x00\x00\x00\x00WEBP", "ascii");
    const pdf = Buffer.from("%PDF-1.7\n", "ascii");
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>');

    expect(validateFileMagicBytes(png, "image/png")).toBe(true);
    expect(validateFileMagicBytes(jpg, "image/jpeg")).toBe(true);
    expect(validateFileMagicBytes(webp, "image/webp")).toBe(true);
    expect(validateFileMagicBytes(pdf, "application/pdf")).toBe(true);
    expect(validateFileMagicBytes(svg, "image/svg+xml")).toBe(true);
  });

  it("menolak file palsu (MIME header tidak cocok dengan isi biner)", () => {
    const fakeHtml = Buffer.from("<html><script>alert(1)</script></html>", "utf-8");
    expect(validateFileMagicBytes(fakeHtml, "image/png")).toBe(false);
    expect(validateFileMagicBytes(fakeHtml, "image/jpeg")).toBe(false);
    expect(validateFileMagicBytes(fakeHtml, "application/pdf")).toBe(false);
    expect(validateFileMagicBytes(fakeHtml, "image/svg+xml")).toBe(false);
  });

  it("mendeteksi ekstensi ganda berbahaya namun tetap mengizinkan nama file normal", () => {
    expect(hasDangerousDoubleExtension("shell.php.png")).toBe(true);
    expect(hasDangerousDoubleExtension("xss.html.jpg")).toBe(true);
    expect(hasDangerousDoubleExtension("payload.svg.webp")).toBe(true);
    expect(hasDangerousDoubleExtension("logo.masjid.2026.png")).toBe(false);
  });

  it("mensanitasi tag dan atribut berbahaya pada SVG", () => {
    const dirty =
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><animate onbegin="alert(1)"/><use href="data:image/svg+xml;base64,abc"/><style>@import url(evil);</style><a href="javascript:alert(1)"><path d="M0 0"/></a></svg>';
    const cleaned = sanitizeSvg(dirty);

    expect(cleaned).not.toContain("<script");
    expect(cleaned).not.toContain("onload");
    expect(cleaned).not.toContain("<animate");
    expect(cleaned).not.toContain("data:image/svg+xml");
    expect(cleaned).not.toContain("@import");
    expect(cleaned).not.toContain("javascript:");
    expect(cleaned).toContain('<path d="M0 0"/>');
  });
});

describe("Kontrol Open Redirect, Rate Limit, dan RBAC", () => {
  it("menolak URL eksternal dan skema berbahaya pada redirect", () => {
    expect(sanitizeRedirectPath("https://evil.example/phish", "/panel")).toBe("/panel");
    expect(sanitizeRedirectPath("//evil.example/phish", "/panel")).toBe("/panel");
    expect(sanitizeRedirectPath("javascript:alert(1)", "/panel")).toBe("/panel");
    expect(sanitizeRedirectPath("/panel/keuangan?tab=1", "/panel")).toBe("/panel/keuangan?tab=1");
  });

  it("membatasi percobaan berulang pada rate limiter", () => {
    const key = `test-${Date.now()}`;
    resetLoginRateLimit(key);
    for (let i = 0; i < 5; i++) {
      expect(checkLoginRateLimit(key).allowed).toBe(true);
    }
    expect(checkLoginRateLimit(key).allowed).toBe(false);
    resetLoginRateLimit(key);

    const visitKey = `visit-${Date.now()}`;
    expect(checkRateLimit("visit-test", visitKey, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("visit-test", visitKey, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("visit-test", visitKey, 2, 60_000).allowed).toBe(false);
  });

  it("menegakkan assertHasPermission sesuai role", () => {
    expect(() => assertHasPermission(["posts.create"], "posts.create")).not.toThrow();
    expect(() => assertHasPermission(["posts.create"], "theme.manage")).toThrowError(
      PermissionError
    );
  });
});
