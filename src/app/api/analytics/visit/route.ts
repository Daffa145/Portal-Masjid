import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

function getJakartaDateString(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

export async function POST(request: Request) {
  try {
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ip = forwardedFor?.split(",")[0]?.trim() || "unknown";
    const limit = checkRateLimit("visit", ip, 60, 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const body = (await request.json().catch(() => null)) as {
      path?: unknown;
      visitorId?: unknown;
    } | null;

    const rawPath = typeof body?.path === "string" ? body.path.trim() : "";
    const rawVisitorId = typeof body?.visitorId === "string" ? body.visitorId.trim() : "";

    if (
      !rawPath ||
      !rawPath.startsWith("/") ||
      rawPath.length > 200 ||
      rawPath.startsWith("/api") ||
      rawPath.startsWith("/_next")
    ) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    if (!rawVisitorId || rawVisitorId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(rawVisitorId)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const admin = createAdminClient();
    const visitDate = getJakartaDateString();

    await admin.from("site_visits").insert({
      visit_date: visitDate,
      path: rawPath,
      visitor_id: rawVisitorId,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
