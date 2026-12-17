"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { createClient } from "@/lib/supabase/server";

export interface FeedbackActionResult {
  ok?: boolean;
  error?: string;
  item?: {
    id: string;
    name: string;
    message: string;
    created_at: string;
  };
}

export async function submitFeedbackAction(
  _prevState: FeedbackActionResult | null,
  formData: FormData
): Promise<FeedbackActionResult> {
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = checkRateLimit("feedback", ip, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return {
      error: `Terlalu banyak kiriman. Silakan tunggu ${Math.ceil(limit.retryAfterSeconds / 60)} menit.`,
    };
  }

  const name = String(formData.get("name") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (name.length < 2 || name.length > 50) {
    return { error: "Nama harus diisi (2–50 karakter)." };
  }
  if (message.length < 5 || message.length > 300) {
    return { error: "Kritik atau saran harus diisi (5–300 karakter)." };
  }

  const supabase = await createClient();
  const { data: setting } = await supabase
    .from("site_settings")
    .select("feedback_enabled")
    .eq("id", 1)
    .single();

  if (setting && setting.feedback_enabled === false) {
    return { error: "Fitur kritik dan saran sedang dinonaktifkan sementara." };
  }

  const { data, error } = await supabase
    .from("feedbacks")
    .insert({ name, message })
    .select("id, name, message, created_at")
    .single();

  if (error || !data) {
    return { error: "Gagal mengirim masukan. Silakan coba lagi." };
  }

  revalidatePath("/");
  revalidatePath("/kontak");
  revalidatePath("/admin/feedback");

  return { ok: true, item: data };
}
