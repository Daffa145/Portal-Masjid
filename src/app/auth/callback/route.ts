import { NextResponse } from "next/server";
import { adminPath, loginPath, sanitizeRedirectPath } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const defaultAdmin = adminPath();
  const next = sanitizeRedirectPath(searchParams.get("next"), defaultAdmin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}${loginPath()}?error=auth_callback_failed`);
}
