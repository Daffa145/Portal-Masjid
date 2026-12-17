import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SiteLogoRecord } from "./resolve";

export async function requirePublicNavActive(key: string): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("site_nav_items")
    .select("is_active")
    .eq("key", key)
    .single();

  if (data && data.is_active === false) {
    redirect("/");
  }
}

export interface SiteSettingsData {
  mosque_name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  whatsapp: string;
  latitude: number | null;
  longitude: number | null;
  feedback_enabled: boolean;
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
  latitude: null,
  longitude: null,
  feedback_enabled: true,
  social_links: { instagram: "", youtube: "", facebook: "" },
};

export async function getSiteSettings(): Promise<SiteSettingsData> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .single();

    if (error || !data) return DEFAULT_SETTINGS;
    return {
      mosque_name: data.mosque_name ?? DEFAULT_SETTINGS.mosque_name,
      tagline: data.tagline ?? DEFAULT_SETTINGS.tagline,
      address: data.address ?? DEFAULT_SETTINGS.address,
      phone: data.phone ?? "",
      email: data.email ?? "",
      whatsapp: data.whatsapp ?? "",
      latitude:
        typeof data.latitude === "number" && Number.isFinite(data.latitude)
          ? data.latitude
          : null,
      longitude:
        typeof data.longitude === "number" && Number.isFinite(data.longitude)
          ? data.longitude
          : null,
      feedback_enabled: data.feedback_enabled !== false,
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
