"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { checkLoginRateLimit, resetLoginRateLimit } from "@/lib/auth/rate-limit";
import { adminPath, loginPath } from "@/lib/paths";

export async function loginAction(
  _prevState: { error?: string } | null,
  formData: FormData
): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email atau kata sandi tidak valid." };
  }

  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rateKey = `${ip}:${email}`;

  const limit = checkLoginRateLimit(rateKey);
  if (!limit.allowed) {
    return {
      error: `Terlalu banyak percobaan login. Silakan coba lagi dalam ${Math.ceil(
        limit.retryAfterSeconds / 60
      )} menit.`,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    // Pesan error generik agar tidak membocorkan apakah email terdaftar
    return { error: "Email atau kata sandi tidak valid." };
  }

  resetLoginRateLimit(rateKey);
  redirect(adminPath());
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(loginPath());
}
