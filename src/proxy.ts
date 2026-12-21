import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  buildAdminPath,
  matchSecretPath,
  resolvePathConfig,
  sanitizeRedirectPath,
} from "@/lib/paths";

function applySecurityHeaders(response: NextResponse, internalPathname: string): NextResponse {
  const isAdminOrLogin =
    internalPathname.startsWith("/admin") || internalPathname.startsWith("/login");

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

function notFoundResponse(internalPathname = "/admin"): NextResponse {
  return applySecurityHeaders(
    new NextResponse("Not Found", { status: 404 }),
    internalPathname
  );
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return applySecurityHeaders(NextResponse.next({ request }), pathname);
  }

  const config = resolvePathConfig();
  const directAdmin = matchSecretPath(pathname, "admin");
  const directLogin = matchSecretPath(pathname, "login");

  if (!config.valid) {
    console.error("[proxy] Konfigurasi path rahasia tidak valid:", config.reason);
    if (directAdmin.matched || directLogin.matched) {
      return notFoundResponse(directAdmin.matched ? "/admin" : "/login");
    }
    return applySecurityHeaders(NextResponse.next({ request }), pathname);
  }

  // Blokir akses langsung ke /admin atau /login saat slug rahasia aktif
  if (config.adminSlug !== "admin" && directAdmin.matched) {
    return notFoundResponse("/admin");
  }
  if (config.loginSlug !== "login" && directLogin.matched) {
    return notFoundResponse("/login");
  }

  const adminMatch = matchSecretPath(pathname, config.adminSlug);
  const loginMatch = matchSecretPath(pathname, config.loginSlug);

  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    if (adminMatch.matched) {
      const loginUrl = new URL(`/${config.loginSlug}`, request.url);
      return applySecurityHeaders(NextResponse.redirect(loginUrl), "/login");
    }
    if (loginMatch.matched) {
      const rewriteUrl = new URL(`/login${search}`, request.url);
      return applySecurityHeaders(NextResponse.rewrite(rewriteUrl, { request }), "/login");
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

  if (adminMatch.matched && !user) {
    const safeNext = sanitizeRedirectPath(
      `${pathname}${search}`,
      buildAdminPath(config.adminSlug)
    );
    const loginUrl = new URL(`/${config.loginSlug}`, request.url);
    loginUrl.searchParams.set("next", safeNext);
    return applySecurityHeaders(NextResponse.redirect(loginUrl), "/login");
  }

  if (loginMatch.matched && user) {
    const adminUrl = new URL(buildAdminPath(config.adminSlug), request.url);
    return applySecurityHeaders(NextResponse.redirect(adminUrl), "/admin");
  }

  if (adminMatch.matched) {
    const internalAdminPath = `/admin${adminMatch.rest}`;
    const rewriteUrl = new URL(`${internalAdminPath}${search}`, request.url);
    const rewriteResponse = NextResponse.rewrite(rewriteUrl, { request });
    response.cookies.getAll().forEach((cookie) => {
      rewriteResponse.cookies.set(cookie);
    });
    return applySecurityHeaders(rewriteResponse, internalAdminPath);
  }

  if (loginMatch.matched) {
    const rewriteUrl = new URL(`/login${search}`, request.url);
    const rewriteResponse = NextResponse.rewrite(rewriteUrl, { request });
    response.cookies.getAll().forEach((cookie) => {
      rewriteResponse.cookies.set(cookie);
    });
    return applySecurityHeaders(rewriteResponse, "/login");
  }

  // Blokir akses langsung lewat URL jika menu navbar publik dinonaktifkan
  const navRouteMap: Array<[string, string]> = [
    ["/profil", "profil"],
    ["/galeri", "galeri"],
    ["/laporan-keuangan", "keuangan"],
    ["/berita", "berita"],
    ["/jadwal-jumat", "jadwal_jumat"],
    ["/doa", "doa"],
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
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
