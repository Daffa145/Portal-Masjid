import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: null } }),
    },
  }),
}));

import { proxy } from "../../proxy";

describe("Proteksi route admin di proxy.ts", () => {
  it("mengarahkan akses /admin tanpa login ke /login dan menyetel header noindex", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";

    const req = new NextRequest("http://localhost:3000/admin/rbac");
    const res = await proxy(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("mengizinkan akses halaman publik / tanpa redirect", async () => {
    const req = new NextRequest("http://localhost:3000/");
    const res = await proxy(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
