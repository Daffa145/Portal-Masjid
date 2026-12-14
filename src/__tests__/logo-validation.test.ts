import { describe, expect, it } from "vitest";
import { getLogoSlot } from "@/lib/logos/registry";
import { sanitizeSvg, validateLogoUpload } from "@/lib/logos/validation";
import { resolveLogoWithFallback, SiteLogoRecord } from "@/lib/logos/resolve";

describe("validateLogoUpload", () => {
  it("menolak tipe file yang tidak diizinkan untuk favicon", () => {
    const faviconSlot = getLogoSlot("favicon")!;
    const res = validateLogoUpload({
      slot: faviconSlot,
      mimeType: "image/jpeg",
      fileSize: 100_000,
      width: 512,
      height: 512,
    });
    expect(res.valid).toBe(false);
  });

  it("menolak dimensi di bawah minimum untuk favicon", () => {
    const faviconSlot = getLogoSlot("favicon")!;
    const res = validateLogoUpload({
      slot: faviconSlot,
      mimeType: "image/png",
      fileSize: 100_000,
      width: 256,
      height: 256,
    });
    expect(res.valid).toBe(false);
  });

  it("menerima file PNG valid sesuai ukuran dan dimensi", () => {
    const headerSlot = getLogoSlot("header")!;
    const res = validateLogoUpload({
      slot: headerSlot,
      mimeType: "image/png",
      fileSize: 50_000,
      width: 240,
      height: 64,
    });
    expect(res.valid).toBe(true);
  });
});

describe("sanitizeSvg", () => {
  it("menghapus script, event handler, dan javascript: URI", () => {
    const dirty = `<svg onload="alert(1)"><script>alert('xss')</script><a href="javascript:alert(2)"><rect width="10" height="10"/></a></svg>`;
    const clean = sanitizeSvg(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onload");
    expect(clean).not.toContain("javascript:");
  });
});

describe("resolveLogoWithFallback", () => {
  const logos: SiteLogoRecord[] = [
    {
      slot_key: "header",
      variant: "light",
      public_url: "https://example.com/header-light.png",
      alt_text: "Header",
      width: 240,
      height: 64,
    },
  ];

  it("menggunakan varian light jika dark kosong, dan fallback ke header jika slot kosong", () => {
    const resolved = resolveLogoWithFallback(logos, "sidebar_admin", "dark");
    expect(resolved?.public_url).toBe("https://example.com/header-light.png");
  });
});
