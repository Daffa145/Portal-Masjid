import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

let mockUser: { id: string } | null = null;

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: mockUser } }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: async () => ({ data: null }),
        }),
      }),
    }),
  }),
}));

import { proxy } from "../../proxy";

describe("Proteksi path rahasia di proxy.ts", () => {
  beforeEach(() => {
    mockUser = null;
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    vi.stubEnv("ADMIN_PATH_SLUG", "k7x2-panel-9f3a");
    vi.stubEnv("LOGIN_PATH_SLUG", "masuk-b81c");
  });

  it("1. /<slug>/keuangan tanpa sesi: redirect ke /<login-slug> dengan parameter next aman", async () => {
    const req = new NextRequest("http://localhost:3000/k7x2-panel-9f3a/keuangan");
    const res = await proxy(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/masuk-b81c?next=%2Fk7x2-panel-9f3a%2Fkeuangan"
    );
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  });

  it("2. /<slug>/keuangan dengan sesi: berhasil (rewrite internal ke /admin/keuangan)", async () => {
    mockUser = { id: "user-1" };
    const req = new NextRequest("http://localhost:3000/k7x2-panel-9f3a/keuangan");
    const res = await proxy(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-rewrite")).toBe(
      "http://localhost:3000/admin/keuangan"
    );
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  });

  it("3. /admin dan /admin/keuangan (akses langsung): 404", async () => {
    const resRoot = await proxy(new NextRequest("http://localhost:3000/admin"));
    const resSub = await proxy(new NextRequest("http://localhost:3000/admin/keuangan"));

    expect(resRoot.status).toBe(404);
    expect(resSub.status).toBe(404);
  });

  it("4. /login (akses langsung): 404", async () => {
    const res = await proxy(new NextRequest("http://localhost:3000/login"));
    expect(res.status).toBe(404);
  });

  it("5. /<login-slug> tanpa sesi: rewrite internal ke /login", async () => {
    const res = await proxy(new NextRequest("http://localhost:3000/masuk-b81c"));

    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3000/login");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  });

  it("6. Env kosong atau tidak valid di production: semua route admin dan login 404", async () => {
    vi.stubEnv("ADMIN_PATH_SLUG", "");
    vi.stubEnv("LOGIN_PATH_SLUG", "");

    const resAdmin = await proxy(new NextRequest("http://localhost:3000/admin"));
    const resLogin = await proxy(new NextRequest("http://localhost:3000/login"));

    expect(resAdmin.status).toBe(404);
    expect(resLogin.status).toBe(404);
  });

  it("7. Aset statis dan /api tidak terpengaruh rewrite", async () => {
    const resApi = await proxy(
      new NextRequest("http://localhost:3000/api/keuangan/export?month=2026-12")
    );
    expect(resApi.status).toBe(200);
    expect(resApi.headers.get("x-middleware-rewrite")).toBeNull();
    expect(resApi.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
