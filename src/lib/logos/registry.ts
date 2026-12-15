export type LogoVariant = "light" | "dark" | "default";

export type AllowedMimeType =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/svg+xml";

export interface LogoSlotDefinition {
  key: string;
  label: string;
  usageLocation: string;
  aspectRatioLabel: string;
  recommendedSize: string;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  maxFileSizeBytes: number;
  allowedTypes: AllowedMimeType[];
  variants: LogoVariant[];
  fallbackSlot?: string;
}

export const LOGO_SLOTS: LogoSlotDefinition[] = [
  {
    key: "header",
    label: "Logo Header Website",
    usageLocation: "Navbar website publik (desktop)",
    aspectRatioLabel: "Landscape / Bebas (tinggi ±40px)",
    recommendedSize: "240×64 px",
    minWidth: 64,
    minHeight: 24,
    maxFileSizeBytes: 2 * 1024 * 1024,
    allowedTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    variants: ["light", "dark"],
  },
  {
    key: "header_mobile",
    label: "Logo Header Mobile",
    usageLocation: "Navbar website publik (layar mobile)",
    aspectRatioLabel: "Persegi atau ringkas",
    recommendedSize: "120×40 px",
    minWidth: 32,
    minHeight: 24,
    maxFileSizeBytes: 2 * 1024 * 1024,
    allowedTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    variants: ["light", "dark"],
    fallbackSlot: "header",
  },
  {
    key: "footer",
    label: "Logo Footer",
    usageLocation: "Bagian bawah (footer) website publik",
    aspectRatioLabel: "Landscape / Bebas",
    recommendedSize: "240×64 px",
    minWidth: 64,
    minHeight: 24,
    maxFileSizeBytes: 2 * 1024 * 1024,
    allowedTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    variants: ["light", "dark"],
    fallbackSlot: "header",
  },
  {
    key: "login",
    label: "Logo Halaman Login",
    usageLocation: "Halaman login portal admin",
    aspectRatioLabel: "Persegi / Landscape",
    recommendedSize: "200×64 px",
    minWidth: 48,
    minHeight: 24,
    maxFileSizeBytes: 2 * 1024 * 1024,
    allowedTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    variants: ["light", "dark"],
    fallbackSlot: "header",
  },
  {
    key: "sidebar_admin",
    label: "Logo Sidebar Admin",
    usageLocation: "Sidebar portal admin",
    aspectRatioLabel: "Landscape ringkas",
    recommendedSize: "180×48 px",
    minWidth: 48,
    minHeight: 24,
    maxFileSizeBytes: 2 * 1024 * 1024,
    allowedTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    variants: ["light", "dark"],
    fallbackSlot: "header",
  },
  {
    key: "splash",
    label: "Logo Splash / Pembuka",
    usageLocation: "Layar pembuka / loading",
    aspectRatioLabel: "Persegi (1:1)",
    recommendedSize: "512×512 px",
    minWidth: 128,
    minHeight: 128,
    maxFileSizeBytes: 2 * 1024 * 1024,
    allowedTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    variants: ["default"],
    fallbackSlot: "header",
  },
  {
    key: "favicon",
    label: "Favicon Browser",
    usageLocation: "Tab browser (wajib persegi, min. 512×512)",
    aspectRatioLabel: "Persegi (1:1)",
    recommendedSize: "512×512 px",
    minWidth: 512,
    minHeight: 512,
    maxFileSizeBytes: 2 * 1024 * 1024,
    allowedTypes: ["image/png", "image/webp", "image/svg+xml"],
    variants: ["default"],
    fallbackSlot: "header",
  },
  {
    key: "app_icon",
    label: "Ikon Aplikasi (PWA)",
    usageLocation: "Ikon layar utama / PWA (512×512)",
    aspectRatioLabel: "Persegi (1:1)",
    recommendedSize: "512×512 px",
    minWidth: 512,
    minHeight: 512,
    maxFileSizeBytes: 2 * 1024 * 1024,
    allowedTypes: ["image/png", "image/webp"],
    variants: ["default"],
    fallbackSlot: "favicon",
  },
  {
    key: "og_image",
    label: "Gambar Pratinjau Sosial (OG Image)",
    usageLocation: "Pratinjau tautan WhatsApp / media sosial",
    aspectRatioLabel: "1.91:1 (±1200×630)",
    recommendedSize: "1200×630 px",
    minWidth: 600,
    minHeight: 315,
    maxFileSizeBytes: 3 * 1024 * 1024,
    allowedTypes: ["image/png", "image/jpeg", "image/webp"],
    variants: ["default"],
    fallbackSlot: "header",
  },
  {
    key: "document",
    label: "Logo Kop Dokumen",
    usageLocation: "Kop laporan dan cetakan resolusi tinggi",
    aspectRatioLabel: "Persegi / Landscape resolusi tinggi",
    recommendedSize: "600×200 px",
    minWidth: 200,
    minHeight: 64,
    maxFileSizeBytes: 3 * 1024 * 1024,
    allowedTypes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    variants: ["default"],
    fallbackSlot: "header",
  },
  {
    key: "hero_bg",
    label: "Background Hero Landing Page",
    usageLocation: "Latar belakang bagian atas (Hero) website publik",
    aspectRatioLabel: "Landscape lebar (16:9)",
    recommendedSize: "1920×1080 px",
    minWidth: 640,
    minHeight: 300,
    maxFileSizeBytes: 4 * 1024 * 1024,
    allowedTypes: ["image/png", "image/jpeg", "image/webp"],
    variants: ["default"],
  },
];

export const LOGO_SLOT_MAP = new Map<string, LogoSlotDefinition>(
  LOGO_SLOTS.map((slot) => [slot.key, slot])
);

export function getLogoSlot(key: string): LogoSlotDefinition | undefined {
  return LOGO_SLOT_MAP.get(key);
}
