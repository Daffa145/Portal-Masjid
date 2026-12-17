export const RESERVED_PATH_SLUGS = new Set([
  "admin",
  "login",
  "masuk",
  "dashboard",
  "panel",
  "api",
  "_next",
  "wp-admin",
  "cms",
  "auth",
]);

const SLUG_REGEX = /^[a-z0-9-]+$/;
const MIN_SLUG_LENGTH = 8;

export interface PathConfig {
  valid: boolean;
  adminSlug: string;
  loginSlug: string;
  reason?: string;
}

export function isValidPathSlug(slug: string): boolean {
  if (!slug || slug.length < MIN_SLUG_LENGTH) return false;
  if (!SLUG_REGEX.test(slug)) return false;
  if (RESERVED_PATH_SLUGS.has(slug)) return false;
  return true;
}

export function resolvePathConfig(
  env: Record<string, string | undefined> = process.env
): PathConfig {
  const isProd = env.NODE_ENV === "production";
  const rawAdmin = (env.ADMIN_PATH_SLUG ?? "").trim();
  const rawLogin = (env.LOGIN_PATH_SLUG ?? "").trim();

  if (!isProd && !rawAdmin && !rawLogin) {
    return { valid: true, adminSlug: "admin", loginSlug: "login" };
  }

  const adminSlug = !isProd && !rawAdmin ? "admin" : rawAdmin;
  const loginSlug = !isProd && !rawLogin ? "login" : rawLogin;

  if (isProd) {
    if (!isValidPathSlug(adminSlug)) {
      return {
        valid: false,
        adminSlug: "",
        loginSlug: "",
        reason: "ADMIN_PATH_SLUG kosong atau tidak valid di production.",
      };
    }
    if (!isValidPathSlug(loginSlug)) {
      return {
        valid: false,
        adminSlug: "",
        loginSlug: "",
        reason: "LOGIN_PATH_SLUG kosong atau tidak valid di production.",
      };
    }
  } else {
    if (rawAdmin && !isValidPathSlug(rawAdmin)) {
      return {
        valid: false,
        adminSlug: "",
        loginSlug: "",
        reason: "ADMIN_PATH_SLUG tidak valid.",
      };
    }
    if (rawLogin && !isValidPathSlug(rawLogin)) {
      return {
        valid: false,
        adminSlug: "",
        loginSlug: "",
        reason: "LOGIN_PATH_SLUG tidak valid.",
      };
    }
  }

  if (adminSlug === loginSlug) {
    return {
      valid: false,
      adminSlug: "",
      loginSlug: "",
      reason: "ADMIN_PATH_SLUG dan LOGIN_PATH_SLUG tidak boleh sama.",
    };
  }

  return { valid: true, adminSlug, loginSlug };
}

export function sanitizeRedirectPath(
  rawPath: string | null | undefined,
  fallback: string
): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

export function matchSecretPath(
  pathname: string,
  slug: string
): { matched: boolean; rest: string } {
  if (!slug) return { matched: false, rest: "" };
  const prefix = `/${slug}`;
  if (pathname === prefix) {
    return { matched: true, rest: "" };
  }
  if (pathname.startsWith(`${prefix}/`)) {
    return { matched: true, rest: pathname.slice(prefix.length) };
  }
  return { matched: false, rest: "" };
}

export function buildAdminPath(adminSlug: string, subPath = ""): string {
  const base = adminSlug ? `/${adminSlug}` : "/admin";
  if (!subPath || subPath === "/") return base;
  const normalized = subPath.startsWith("/") ? subPath : `/${subPath}`;
  return `${base}${normalized}`;
}

export function adminPath(subPath = ""): string {
  const cfg = resolvePathConfig();
  return buildAdminPath(cfg.valid ? cfg.adminSlug : "admin", subPath);
}

export function loginPath(nextPath?: string): string {
  const cfg = resolvePathConfig();
  const base = cfg.valid && cfg.loginSlug ? `/${cfg.loginSlug}` : "/login";
  if (!nextPath) return base;
  const safeNext = sanitizeRedirectPath(nextPath, adminPath());
  return `${base}?next=${encodeURIComponent(safeNext)}`;
}
