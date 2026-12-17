import { describe, expect, it } from "vitest";
import {
  buildThemeCssVariables,
  DEFAULT_THEME_COLORS,
  isValidHexColor,
  resolveThemeColors,
  validateThemeColorsInput,
} from "@/lib/theme/colors";

describe("Kustomisasi warna tema (src/lib/theme/colors.ts)", () => {
  it("mempertahankan warna default Light & Dark mode saat ini", () => {
    expect(DEFAULT_THEME_COLORS.light.bgPrimary).toBe("#fdfcf8");
    expect(DEFAULT_THEME_COLORS.light.accentPrimary).toBe("#065f46");
    expect(DEFAULT_THEME_COLORS.light.accentGold).toBe("#9a651a");

    expect(DEFAULT_THEME_COLORS.dark.bgPrimary).toBe("#0b1412");
    expect(DEFAULT_THEME_COLORS.dark.accentPrimary).toBe("#10b981");
    expect(DEFAULT_THEME_COLORS.dark.accentGold).toBe("#e0a94f");
  });

  it("memvalidasi kode hex dengan ketat dan menolak injeksi CSS", () => {
    expect(isValidHexColor("#065f46")).toBe(true);
    expect(isValidHexColor("#FFFFFF")).toBe(true);
    expect(isValidHexColor("#fff")).toBe(false);
    expect(isValidHexColor("065f46")).toBe(false);
    expect(isValidHexColor("red; } body { display: none")).toBe(false);
    expect(isValidHexColor("")).toBe(false);
  });

  it("menggabungkan warna parsial dengan aman dan mengabaikan nilai tidak valid", () => {
    const resolved = resolveThemeColors({
      light: {
        accentPrimary: "#1D4ED8",
        bgPrimary: "invalid-css",
      },
      dark: {
        accentGold: "#F59E0B",
      },
    });

    expect(resolved.light.accentPrimary).toBe("#1d4ed8");
    expect(resolved.light.bgPrimary).toBe(DEFAULT_THEME_COLORS.light.bgPrimary);
    expect(resolved.dark.accentGold).toBe("#f59e0b");
    expect(resolved.dark.bgCard).toBe(DEFAULT_THEME_COLORS.dark.bgCard);
  });

  it("menolak payload warna yang tidak lengkap atau bukan hex valid", () => {
    expect(validateThemeColorsInput(null).valid).toBe(false);
    expect(
      validateThemeColorsInput({
        light: { ...DEFAULT_THEME_COLORS.light, bgPrimary: "not-hex" },
        dark: DEFAULT_THEME_COLORS.dark,
      }).valid
    ).toBe(false);

    const ok = validateThemeColorsInput(DEFAULT_THEME_COLORS);
    expect(ok.valid).toBe(true);
    expect(ok.data).toEqual(DEFAULT_THEME_COLORS);
  });

  it("menghasilkan CSS variables :root dan .dark yang valid", () => {
    const css = buildThemeCssVariables(DEFAULT_THEME_COLORS);
    expect(css).toContain(":root{");
    expect(css).toContain("--bg-primary:#fdfcf8;");
    expect(css).toContain("}.dark{");
    expect(css).toContain("--bg-primary:#0b1412;");
  });
});
