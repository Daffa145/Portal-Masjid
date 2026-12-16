# Rencana Implementasi Path Rahasia (Admin & Login)

Dokumen ini berisi rencana perubahan untuk menerapkan **path rahasia** pada portal admin dan halaman login (**Next.js 16 App Router + TypeScript + Supabase**) tanpa mengubah nama folder/route internal (`src/app/admin` dan `src/app/login`).

---

## 1. Environment Variables (Server-Only)

- `ADMIN_PATH_SLUG` — contoh: `k7x2-panel-9f3a` (alamat browser: `/<ADMIN_PATH_SLUG>/...`)
- `LOGIN_PATH_SLUG` — contoh: `masuk-b81c` (alamat browser: `/<LOGIN_PATH_SLUG>`)
- **Dilarang** memakai awalan `NEXT_PUBLIC_` agar tidak ikut masuk ke bundle JavaScript publik.
- **Aturan validasi**:
  - Karakter yang diizinkan: `a-z`, `0-9`, dan `-` (`^[a-z0-9-]+$`)
  - Panjang minimal: `8` karakter
  - Bukan kata umum/dicadangkan: `admin`, `login`, `masuk`, `dashboard`, `panel`, `api`, `_next`, `wp-admin`, `cms`, `auth`
  - `ADMIN_PATH_SLUG` tidak boleh sama dengan `LOGIN_PATH_SLUG`
- **Perilaku per environment**:
  - **Production (`NODE_ENV === "production"`)**: Jika kosong atau tidak valid → **FAIL CLOSED** (semua route admin & login mengembalikan **404**, error dicatat di log server).
  - **Development**: Jika kosong, boleh memakai default `"admin"` dan `"login"` (tetap divalidasi jika diisi).
- Perbarui `.env.example` dengan placeholder tanpa nilai rahasia asli.

---

## 2. Arsitektur Implementasi

### A. Helper Alamat (`src/lib/paths.ts`) & Client Context (`useAdminPath()`)
- `getPathSlugs()` (server-only): membaca & memvalidasi `ADMIN_PATH_SLUG` dan `LOGIN_PATH_SLUG`.
- `adminPath(subPath = "")`: menghasilkan `/<ADMIN_PATH_SLUG>` atau `/<ADMIN_PATH_SLUG>/...`.
- `loginPath(nextPath?)`: menghasilkan `/<LOGIN_PATH_SLUG>` (dengan sanitasi parameter `next` agar hanya path internal aman, tanpa open redirect).
- `sanitizeRedirectPath(rawPath, fallback)`: menolak URL eksternal (`http://`, `//`, `\`).
- **Distribusi ke Client Components**:
  - Server Component `src/app/admin/layout.tsx` (yang sudah terautentikasi) meneruskan `adminSlug` melalui props ke `AdminShell`.
  - `AdminShell` menyediakan `AdminPathContext` dan hook `useAdminPath()` untuk komponen klien (`AdminSidebar`, `FinanceNav`, dll.).

### B. Rewrite & Proteksi di `proxy.ts`
- Integrasikan dengan logika `proxy.ts` yang sudah ada (refresh sesi Supabase `@supabase/ssr`, pembatasan host `backportal.*` / publik, security headers, dan blokir menu navbar publik yang nonaktif).
- **Aturan routing**:
  1. Jika di production env tidak valid/kosong → akses ke `/admin*`, `/login*`, maupun slug apa pun yang menuju admin/login mengembalikan **404**.
  2. Akses langsung ke `/admin`, `/admin/*`, atau `/login` dari luar → mengembalikan **404 standar** (bukan `401/403` dan bukan redirect).
  3. Request ke `/<ADMIN_PATH_SLUG>` atau `/<ADMIN_PATH_SLUG>/*`:
     - Jika belum login → redirect ke `/<LOGIN_PATH_SLUG>?next=<safe_internal_path>`.
     - Jika sudah login → `NextResponse.rewrite` internal ke `/admin/...` (mempertahankan header `X-Robots-Tag: noindex, nofollow`).
  4. Request ke `/<LOGIN_PATH_SLUG>`:
     - Jika sudah login → redirect ke `/<ADMIN_PATH_SLUG>`.
     - Jika belum login → `NextResponse.rewrite` internal ke `/login`.
  5. Matcher tetap mengecualikan `_next/static`, `_next/image`, `favicon.ico`, serta tidak mengganggu `/api/*` dan aset statis.

---

## 3. Daftar Titik Perubahan di Codebase

### File Baru / Konfigurasi Pendukung
- `src/lib/paths.ts` — validasi slug, helper `adminPath()`, `loginPath()`, `sanitizeRedirectPath()`.
- `src/components/admin/admin-path-context.tsx` — React Context + `useAdminPath()` untuk komponen klien admin.
- `src/app/robots.ts` — konfigurasi `robots.txt` publik (tidak mencantumkan slug rahasia maupun `/admin`/`/login`).
- `DEPLOY.md` — dokumentasi deployment Vercel, Allowed Redirect URLs Supabase Auth, dan prosedur rotasi/penggantian slug.
- `.env.example` — tambah placeholder `ADMIN_PATH_SLUG` dan `LOGIN_PATH_SLUG`.

### Penggantian Literal `"/admin"` & `"/login"`
- **Auth & Callback**:
  - `src/app/login/actions.ts` (`redirect(adminPath())`, `redirect(loginPath())`, dukungan `next` yang disanitasi)
  - `src/app/auth/callback/route.ts` (default `next` memakai `adminPath()`, sanitasi `next`)
- **Layout & Navigasi Admin**:
  - `src/app/admin/layout.tsx` (`redirect(loginPath())`, kirim `adminSlug` ke `AdminShell`)
  - `src/components/admin/admin-shell.tsx` (bungkus dengan `AdminPathProvider`)
  - `src/components/admin/admin-sidebar.tsx` (pakai `useAdminPath()`)
  - `src/components/admin/finance-nav.tsx` (pakai `useAdminPath()`)
- **Halaman Admin (`redirect()`, `Link href`, `baseHref`, `queryPrefix`)**:
  - `src/app/admin/announcements/page.tsx`
  - `src/app/admin/events/page.tsx`
  - `src/app/admin/gallery/page.tsx`
  - `src/app/admin/posts/page.tsx`
  - `src/app/admin/profile/page.tsx`
  - `src/app/admin/navbar/page.tsx`
  - `src/app/admin/rbac/page.tsx`
  - `src/app/admin/settings/page.tsx`
  - `src/app/admin/settings/logos/page.tsx`
  - `src/app/admin/keuangan/page.tsx`
  - `src/app/admin/keuangan/akun/page.tsx`
  - `src/app/admin/keuangan/dana/page.tsx`
  - `src/app/admin/keuangan/donasi/page.tsx`
  - `src/app/admin/keuangan/integritas/page.tsx`
  - `src/app/admin/keuangan/kategori/page.tsx`
  - `src/app/admin/keuangan/laporan/page.tsx`
  - `src/app/admin/keuangan/periode/page.tsx`
  - `src/app/admin/keuangan/transaksi/page.tsx`
  - `src/app/admin/keuangan/transaksi/actions.ts`
  - `src/app/admin/keuangan/transaksi/baru/page.tsx`
  - `src/app/admin/keuangan/transaksi/[id]/page.tsx`
- **Tetap Memakai Path Internal (Dengan Komentar Singkat)**:
  - Seluruh `revalidatePath("/admin...")` di `src/app/admin/**/actions.ts` tetap memakai path internal `/admin/...`.

---

## 4. Pengujian & Aturan Statis

- **Tes Statis (`src/__tests__/no-hardcoded-admin-paths.test.ts`)**: Memastikan tidak ada string literal berawalan `"/admin` atau `"/login` di luar `src/lib/paths.ts`, `proxy.ts`, dan pemanggilan `revalidatePath(...)`.
- **Unit Test (`src/__tests__/paths.test.ts` & `src/__tests__/route-protection.test.ts`)**:
  1. `/<ADMIN_PATH_SLUG>/keuangan` tanpa sesi → redirect ke `/<LOGIN_PATH_SLUG>?next=...`
  2. `/<ADMIN_PATH_SLUG>/keuangan` dengan sesi → rewrite ke `/admin/keuangan`
  3. `/admin` dan `/admin/keuangan` (akses langsung) → `404`
  4. `/login` (akses langsung) → `404`
  5. `/<LOGIN_PATH_SLUG>` → rewrite ke `/login`
  6. Env kosong atau tidak valid di production → semua route admin & login `404`
  7. Parameter redirect tujuan berisi URL eksternal → ditolak (tanpa open redirect)
  8. Aset statis dan `/api/*` tetap berjalan normal
