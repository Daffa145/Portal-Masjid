export interface ThemePalette {
  bgPrimary: string;
  bgSecondary: string;
  bgCard: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentPrimary: string;
  accentPrimaryHover: string;
  accentPrimaryForeground: string;
  accentGold: string;
  accentGoldSoft: string;
  borderSubtle: string;
}

export interface ThemeColorsConfig {
  light: ThemePalette;
  dark: ThemePalette;
}

export const DEFAULT_THEME_COLORS: ThemeColorsConfig = {
  light: {
    bgPrimary: "#fdfcf8",
    bgSecondary: "#f5f3ec",
    bgCard: "#ffffff",
    textPrimary: "#0f1c16",
    textSecondary: "#283b33",
    textMuted: "#3d5248",
    accentPrimary: "#065f46",
    accentPrimaryHover: "#044e3a",
    accentPrimaryForeground: "#ffffff",
    accentGold: "#9a651a",
    accentGoldSoft: "#edf5f1",
    borderSubtle: "#e4e0d5",
  },
  dark: {
    bgPrimary: "#0b1412",
    bgSecondary: "#111d1a",
    bgCard: "#152420",
    textPrimary: "#f1f5f3",
    textSecondary: "#b6c7bf",
    textMuted: "#849a90",
    accentPrimary: "#10b981",
    accentPrimaryHover: "#34d399",
    accentPrimaryForeground: "#052e22",
    accentGold: "#e0a94f",
    accentGoldSoft: "#2b2415",
    borderSubtle: "#21352f",
  },
};

export const THEME_COLOR_FIELDS: Array<{
  key: keyof ThemePalette;
  label: string;
  cssVar: string;
}> = [
  { key: "bgPrimary", label: "Latar Utama", cssVar: "--bg-primary" },
  { key: "bgSecondary", label: "Latar Sekunder", cssVar: "--bg-secondary" },
  { key: "bgCard", label: "Latar Card", cssVar: "--bg-card" },
  { key: "textPrimary", label: "Teks Utama", cssVar: "--text-primary" },
  { key: "textSecondary", label: "Teks Sekunder", cssVar: "--text-secondary" },
  { key: "textMuted", label: "Teks Redup", cssVar: "--text-muted" },
  { key: "accentPrimary", label: "Aksen Utama", cssVar: "--accent-primary" },
  { key: "accentPrimaryHover", label: "Aksen Utama (Hover)", cssVar: "--accent-primary-hover" },
  { key: "accentPrimaryForeground", label: "Teks Tombol Utama", cssVar: "--accent-primary-foreground" },
  { key: "accentGold", label: "Aksen Gold", cssVar: "--accent-gold" },
  { key: "accentGoldSoft", label: "Latar Lembut Aksen", cssVar: "--accent-gold-soft" },
  { key: "borderSubtle", label: "Garis / Border", cssVar: "--border-subtle" },
];

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function isValidHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_REGEX.test(value.trim());
}

function mergePalette(
  raw: unknown,
  fallback: ThemePalette
): ThemePalette {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const next: ThemePalette = { ...fallback };
  for (const field of THEME_COLOR_FIELDS) {
    const candidate = obj[field.key];
    if (isValidHexColor(candidate)) {
      next[field.key] = candidate.trim().toLowerCase();
    }
  }
  return next;
}

export function resolveThemeColors(raw: unknown): ThemeColorsConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    light: mergePalette(obj.light, DEFAULT_THEME_COLORS.light),
    dark: mergePalette(obj.dark, DEFAULT_THEME_COLORS.dark),
  };
}

export function validateThemeColorsInput(raw: unknown): {
  valid: boolean;
  data?: ThemeColorsConfig;
  error?: string;
} {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Format warna tema tidak valid." };
  }
  const obj = raw as Record<string, unknown>;
  for (const mode of ["light", "dark"] as const) {
    const modeObj = obj[mode];
    if (!modeObj || typeof modeObj !== "object") {
      return { valid: false, error: `Palet warna ${mode} tidak ditemukan.` };
    }
    const record = modeObj as Record<string, unknown>;
    for (const field of THEME_COLOR_FIELDS) {
      if (!isValidHexColor(record[field.key])) {
        return {
          valid: false,
          error: `Warna "${field.label}" pada mode ${mode === "light" ? "Light" : "Dark"} harus berupa kode hex valid (#RRGGBB).`,
        };
      }
    }
  }
  return { valid: true, data: resolveThemeColors(raw) };
}

function paletteToCssLines(palette: ThemePalette): string {
  return THEME_COLOR_FIELDS.map((f) => `${f.cssVar}:${palette[f.key]};`).join("");
}

export function buildThemeCssVariables(colors: ThemeColorsConfig): string {
  const safe = resolveThemeColors(colors);
  return `:root{${paletteToCssLines(safe.light)}}.dark{${paletteToCssLines(safe.dark)}}`;
}
