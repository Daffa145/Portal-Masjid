import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function applySecurityHeaders(response: NextResponse, pathname: string): NextResponse {
  const isAdminOrLogin = pathname.startsWith("/admin") || pathname.startsWith("/login");

  if (isAdminOrLogin) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabaseUrl} https://*.tile.openstreetmap.org https://unpkg.com`,
    `connect-src 'self' ${supabaseUrl} https://nominatim.openstreetmap.org`,
    "font-src 'self' data:",
    "frame-ancestors 'none'",
  ].join("; ");

  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") ?? "";
  const isBackportal = host.startsWith("backportal.");

  // Di domain publik utama, sembunyikan /login dan /admin
  if (!isBackportal && (pathname.startsWith("/login") || pathname.startsWith("/admin"))) {
    return applySecurityHeaders(
      NextResponse.redirect(new URL("/", request.url)),
      pathname
    );
  }

  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    if (pathname.startsWith("/admin")) {
      return applySecurityHeaders(
        NextResponse.redirect(new URL("/login", request.url)),
        pathname
      );
    }
    return applySecurityHeaders(response, pathname);
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (pathname.startsWith("/admin") && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return applySecurityHeaders(NextResponse.redirect(loginUrl), pathname);
  }

  if (pathname === "/login" && user) {
    return applySecurityHeaders(
      NextResponse.redirect(new URL("/admin", request.url)),
      pathname
    );
  }

  // Blokir akses langsung lewat URL jika menu navbar publik dinonaktifkan
  const navRouteMap: Array<[string, string]> = [
    ["/profil", "profil"],
    ["/galeri", "galeri"],
    ["/laporan-keuangan", "keuangan"],
    ["/berita", "berita"],
    ["/kontak", "kontak"],
  ];
  const matchedNav = navRouteMap.find(([prefix]) => pathname.startsWith(prefix));
  if (matchedNav) {
    const { data: navItem } = await supabase
      .from("site_nav_items")
      .select("is_active")
      .eq("key", matchedNav[1])
      .single();

    if (navItem && navItem.is_active === false) {
      return applySecurityHeaders(
        NextResponse.redirect(new URL("/", request.url)),
        pathname
      );
    }
  }

  return applySecurityHeaders(response, pathname);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
