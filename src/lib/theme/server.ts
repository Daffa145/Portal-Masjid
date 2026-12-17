import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_THEME_COLORS,
  resolveThemeColors,
  type ThemeColorsConfig,
} from "@/lib/theme/colors";

export interface ThemeColorHistoryItem {
  id: string;
  label: string;
  theme_colors: ThemeColorsConfig;
  created_at: string;
}

export async function getThemeColors(): Promise<ThemeColorsConfig> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("theme_colors")
      .eq("id", 1)
      .single();

    if (error || !data) return DEFAULT_THEME_COLORS;
    return resolveThemeColors(data.theme_colors);
  } catch {
    return DEFAULT_THEME_COLORS;
  }
}

export async function getThemeColorHistory(limit = 15): Promise<ThemeColorHistoryItem[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("theme_color_history")
      .select("id, label, theme_colors, created_at")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error || !data) return [];
    return data.map((row) => ({
      id: row.id,
      label: row.label,
      theme_colors: resolveThemeColors(row.theme_colors),
      created_at: row.created_at,
    }));
  } catch {
    return [];
  }
}
