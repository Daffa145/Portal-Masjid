import { getLogoSlot, LogoVariant } from "./registry";

export interface SiteLogoRecord {
  slot_key: string;
  variant: LogoVariant;
  public_url: string;
  alt_text: string;
  width: number | null;
  height: number | null;
}

/**
 * Mencari logo terbaik dengan aturan fallback:
 * 1. Slot & varian yang diminta (mis. sidebar_admin + dark)
 * 2. Jika varian dark kosong -> pakai varian light pada slot yang sama
 * 3. Jika varian default atau light kosong -> telusuri fallbackSlot (sampai header)
 */
export function resolveLogoWithFallback(
  logos: SiteLogoRecord[],
  slotKey: string,
  preferredVariant: "light" | "dark"
): SiteLogoRecord | null {
  const find = (key: string, variant: LogoVariant) =>
    logos.find((l) => l.slot_key === key && l.variant === variant) ?? null;

  const visited = new Set<string>();
  let currentKey: string | undefined = slotKey;

  while (currentKey && !visited.has(currentKey)) {
    visited.add(currentKey);
    const slotDef = getLogoSlot(currentKey);

    if (!slotDef) break;

    if (slotDef.variants.includes("default")) {
      const foundDefault = find(currentKey, "default");
      if (foundDefault) return foundDefault;
    } else {
      if (preferredVariant === "dark") {
        const foundDark = find(currentKey, "dark");
        if (foundDark) return foundDark;
      }
      const foundLight = find(currentKey, "light");
      if (foundLight) return foundLight;
    }

    currentKey = slotDef.fallbackSlot;
  }

  return null;
}
