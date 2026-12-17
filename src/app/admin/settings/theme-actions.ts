"use server";

import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/audit/logger";
import { PERMISSIONS, requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_THEME_COLORS,
  THEME_COLOR_FIELDS,
  validateThemeColorsInput,
} from "@/lib/theme/colors";

export interface ThemeActionState {
  ok?: boolean;
  error?: string;
  message?: string;
}

export async function saveThemeColorsAction(
  _prevState: ThemeActionState | null,
  formData: FormData
): Promise<ThemeActionState> {
  const { userId } = await requirePermission(PERMISSIONS.THEME_MANAGE);

  const label =
    String(formData.get("label") ?? "").trim().slice(0, 80) || "Kustomisasi Warna";

  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};

  for (const field of THEME_COLOR_FIELDS) {
    light[field.key] = String(formData.get(`light_${field.key}`) ?? "").trim();
    dark[field.key] = String(formData.get(`dark_${field.key}`) ?? "").trim();
  }

  const parsed = validateThemeColorsInput({ light, dark });
  if (!parsed.valid || !parsed.data) {
    return { error: parsed.error ?? "Data warna tidak valid." };
  }

  const supabase = await createClient();
  const { error: updateErr } = await supabase
    .from("site_settings")
    .update({
      theme_colors: parsed.data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  if (updateErr) {
    return { error: "Gagal menyimpan warna tema ke database." };
  }

  await supabase.from("theme_color_history").insert({
    label,
    theme_colors: parsed.data,
    actor_id: userId,
  });

  await logActivity({
    actorId: userId,
    action: "settings.theme_updated",
    targetType: "site_settings",
    targetId: "1",
    metadata: { label },
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");

  return { ok: true, message: "Warna tema berhasil disimpan & diterapkan." };
}

export async function resetThemeColorsAction(): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.THEME_MANAGE);
  const supabase = await createClient();

  await supabase
    .from("site_settings")
    .update({
      theme_colors: DEFAULT_THEME_COLORS,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  await supabase.from("theme_color_history").insert({
    label: "Reset ke Warna Default",
    theme_colors: DEFAULT_THEME_COLORS,
    actor_id: userId,
  });

  await logActivity({
    actorId: userId,
    action: "settings.theme_reset",
    targetType: "site_settings",
    targetId: "1",
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
}

export async function restoreThemeHistoryAction(formData: FormData): Promise<void> {
  const { userId } = await requirePermission(PERMISSIONS.THEME_MANAGE);
  const historyId = String(formData.get("historyId") ?? "");
  if (!historyId) return;

  const supabase = await createClient();
  const { data: row } = await supabase
    .from("theme_color_history")
    .select("label, theme_colors")
    .eq("id", historyId)
    .single();

  if (!row) return;
  const parsed = validateThemeColorsInput(row.theme_colors);
  if (!parsed.valid || !parsed.data) return;

  await supabase
    .from("site_settings")
    .update({
      theme_colors: parsed.data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  await supabase.from("theme_color_history").insert({
    label: `Pulihkan: ${row.label}`.slice(0, 80),
    theme_colors: parsed.data,
    actor_id: userId,
  });

  await logActivity({
    actorId: userId,
    action: "settings.theme_restored",
    targetType: "theme_color_history",
    targetId: historyId,
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
}

export async function deleteThemeHistoryAction(formData: FormData): Promise<void> {
  await requirePermission(PERMISSIONS.THEME_MANAGE);
  const historyId = String(formData.get("historyId") ?? "");
  if (!historyId) return;

  const supabase = await createClient();
  await supabase.from("theme_color_history").delete().eq("id", historyId);

  revalidatePath("/admin/settings");
}
