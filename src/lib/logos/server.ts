import { createClient } from "@/lib/supabase/server";
import { SiteLogoRecord } from "./resolve";

export interface SiteSettingsData {
  mosque_name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  whatsapp: string;
  social_links: {
    instagram?: string;
    youtube?: string;
    facebook?: string;
  };
}

const DEFAULT_SETTINGS: SiteSettingsData = {
  mosque_name: "Masjid Raya Al-Ikhlas",
  tagline: "Pusat Ibadah, Dakwah, dan Pemberdayaan Umat",
  address: "Jl. Contoh No. 1, Indonesia",
  phone: "",
  email: "",
  whatsapp: "",
  social_links: { instagram: "", youtube: "", facebook: "" },
};

export async function getSiteSettings(): Promise<SiteSettingsData> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("mosque_name, tagline, address, phone, email, whatsapp, social_links")
      .eq("id", 1)
      .single();

    if (error || !data) return DEFAULT_SETTINGS;
    return {
      ...DEFAULT_SETTINGS,
      ...data,
      social_links: (data.social_links as SiteSettingsData["social_links"]) ?? {},
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function getAllSiteLogos(): Promise<SiteLogoRecord[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_logos")
      .select("slot_key, variant, public_url, alt_text, width, height");

    if (error || !data) return [];
    return data as SiteLogoRecord[];
  } catch {
    return [];
  }
}
