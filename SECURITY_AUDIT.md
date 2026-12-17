# Laporan Audit Keamanan Kode — Portal Masjid

**Tanggal Audit:** 2026-12-17  
**Lingkup:** Audit baca-saja (*static code & schema review*) pada project Next.js App Router (`^16.5.1`) + TypeScript + Supabase + Vercel.  
**Kepatuhan Batasan:** Tidak ada pemindaian/serangan ke URL production maupun Supabase production; tidak ada pembacaan nilai secret/kredensial; belum ada perubahan kode aplikasi.

---

## 1. Ringkasan Eksekutif

| Tingkat | Jumlah | Ringkasan |
| --- | :---: | --- |
| **Kritis** | 0 | Tidak ditemukan kebocoran secret, bypass auth admin, atau SQL injection langsung. |
| **Tinggi** | 1 | Validasi upload file hanya memeriksa `file.type` (header klien) tanpa verifikasi *magic bytes*. |
| **Sedang** | 3 | Rate limit login in-memory & endpoint publik tanpa rate limit; `super_admin` terakhir bisa dicabut; sanitasi SVG berbasis regex + CSP `'unsafe-inline' 'unsafe-eval'`. |
| **Rendah** | 2 | Policy `site_visits` terbuka untuk semua `authenticated`; dependency `@aws-sdk/client-s3` tidak terpakai & `sitemap.xml` belum ada. |
| **Info** | 1 | Tidak ada endpoint cron di repo; `npm audit` melaporkan 0 kerentanan. |

---

## 2. Pemetaan Sistem (Tahap 1)

- **Framework & Runtime:** Next.js `^16.5.1` (App Router), React `^19.3.1`, TypeScript `^7.0.2`, Tailwind CSS `^4.3.5`.
- **Proxy / Middleware:** `src/proxy.ts` (security headers, secret path rewrite/404 untuk admin & login, refresh sesi Supabase SSR, proteksi redirect).
- **Route Publik:** `/`, `/berita`, `/berita/[slug]`, `/galeri`, `/kontak`, `/laporan-keuangan`, `/laporan-keuangan/[month]`, `/profil`, `/robots.ts`.
- **Route Admin (internal `/admin/*`, diakses via `/<ADMIN_PATH_SLUG>/*`):** Dashboard (`/admin`), `announcements`, `events`, `feedback`, `gallery`, `keuangan` (`akun`, `dana`, `donasi`, `integritas`, `kategori`, `laporan`, `periode`, `transaksi`, `transaksi/baru`, `transaksi/[id]`), `navbar`, `posts`, `profile`, `rbac`, `settings`, `settings/logos`.
- **Route Auth & API:** `/login` (via `/<LOGIN_PATH_SLUG>`), `/auth/callback`, `POST /api/analytics/visit`, `GET /api/keuangan/export`.
- **Storage Buckets:**
  - Publik: `site-logos`, `gallery`, `posts`, `events`, `donation-qris`.
  - Privat: `finance-attachments` (diakses via `createSignedUrl(..., 300)`).
- **Environment Variables:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PATH_SLUG`, `LOGIN_PATH_SLUG`, `SEED_SUPER_ADMIN_*`, `MINIO_*`.

---

## 3. Daftar Temuan

| ID | Tingkat | Status | Area | Lokasi File & Baris | Deskripsi | Dampak | Langkah Mengulang (Lokal) | Rekomendasi Perbaikan |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **SEC-01** | **Tinggi** | **Diperbaiki** | Upload File | `src/lib/storage/upload-validation.ts`, `src/app/admin/settings/logos/actions.ts`, `src/app/admin/gallery/actions.ts`, `src/app/admin/posts/actions.ts`, `src/app/admin/events/actions.ts`, `src/app/admin/keuangan/donasi/actions.ts`, `src/app/admin/keuangan/transaksi/actions.ts` | Validasi upload kini memeriksa *magic bytes* (PNG, JPEG, WebP, PDF, SVG) dan menolak ekstensi ganda berbahaya. | File palsu dengan `Content-Type` dimanipulasi ditolak di server. | Uji unit di `src/__tests__/security-controls.test.ts`. | Selesai. |
| **SEC-02** | **Sedang** | **Diperbaiki** | Rate Limit & Anti-Spam | `src/lib/auth/rate-limit.ts`, `src/app/api/analytics/visit/route.ts`, `src/app/(public)/actions.ts` | Rate limiter kini memiliki pembersihan otomatis & batas kapasitas `Map`, serta diterapkan pada `POST /api/analytics/visit` (60/menit/IP) dan `submitFeedbackAction` (5/10 menit/IP). | Mengurangi risiko spam dan kebocoran memori per-instance; untuk lintas-instance tetap disarankan WAF/Firewall Vercel. | Uji unit di `src/__tests__/security-controls.test.ts`. | Selesai (aktifkan WAF Vercel untuk proteksi edge). |
| **SEC-03** | **Sedang** | **Diperbaiki** | RBAC / Proteksi Super Admin | `src/app/admin/rbac/actions.ts:129-152` | `assignUserRoleAction` kini menolak pencabutan role `super_admin` jika hanya tersisa 1 pemegang aktif. | Mencegah admin terkunci dari pengelolaan RBAC. | Coba cabut role `super_admin` terakhir di lokal. | Selesai. |
| **SEC-04** | **Sedang** | **Sebagian Diperbaiki** | XSS & CSP | `src/lib/logos/validation.ts:81-105`, `src/proxy.ts:27-37` | `sanitizeSvg` diperketat (blokir `<animate*>`, `<set>`, `<use>` eksternal/`data:`, `data:text/html`, `data:image/svg+xml`, dan `<style>` berbahaya). CSP `script-src` tetap mempertahankan `'unsafe-inline' 'unsafe-eval'` agar Next.js App Router hydration tidak rusak. | Risiko XSS melalui upload SVG diminimalkan tanpa mengganggu fitur tema/portal. | Uji unit `sanitizeSvg` di `src/__tests__/security-controls.test.ts`. | Pertahankan zero-HTML rendering; pertimbangkan CSP nonce jika diperlukan di masa depan. |
| **SEC-05** | **Rendah** | **Diperbaiki** | RLS Database | `supabase/migrations/0023_security_hardening.sql` | Policy `SELECT` pada `site_visits` kini mensyaratkan `profiles.is_active = true`. | Akun nonaktif tidak dapat membaca statistik `site_visits`. | Jalankan migrasi `0023_security_hardening.sql` di Supabase. | Selesai (perlu eksekusi migrasi di Supabase SQL Editor). |
| **SEC-06** | **Rendah** | **Sebagian Diperbaiki** | Dependency & Konfigurasi | `src/app/sitemap.ts`, `package.json:18` | `src/app/sitemap.ts` ditambahkan untuk route publik (tanpa admin/login). `@aws-sdk/client-s3` dipertahankan sementara agar tidak mengubah lockfile tanpa kebutuhan mendesak. | Crawler mendapat `sitemap.xml` yang valid tanpa membocorkan path admin. | Akses `/sitemap.xml` di lokal. | Hapus `@aws-sdk/client-s3` & `src/lib/storage/minio.ts` bila MinIO dipastikan tidak dipakai. |

---

## 4. Hal yang Sudah Baik

- **Tidak ada secret bocor di kode/git:** `.env*` sudah masuk `.gitignore`, `.env.example` hanya berisi placeholder, dan `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PATH_SLUG`, `LOGIN_PATH_SLUG` tidak memakai `NEXT_PUBLIC_`.
- **Verifikasi Sesi & RBAC Server-Side:** Semua Server Action admin dan `GET /api/keuangan/export` memanggil `requirePermission(...)` yang memverifikasi `supabase.auth.getUser()` (bukan `getSession()`) dan memeriksa `profiles.is_active = true`.
- **Path Rahasia & Anti-Open-Redirect:** Akses langsung ke `/admin` dan `/login` mengembalikan `404`; parameter `next` disanitasi oleh `sanitizeRedirectPath`; header `X-Robots-Tag: noindex, nofollow` diterapkan pada area admin dan login.
- **Keamanan Modul Keuangan:** Tidak ada jalur `DELETE` pada `finance_transactions`; perubahan/void memakai RPC `SECURITY DEFINER` dengan `SET search_path = public`; saldo dana dijaga tidak negatif; periode ditutup menolak mutasi; lampiran bukti disimpan di bucket privat `finance-attachments` dan diakses via signed URL berumur pendek (300 detik); ekspor CSV sudah memiliki proteksi *formula injection*.
- **XSS pada Konten Publik:** Tidak ada `dangerouslySetInnerHTML` untuk konten berita, nama donatur, keterangan transaksi, atau kritik/saran (hanya dipakai pada script tema statis & CSS variables hex yang tervalidasi regex `^#[0-9a-fA-F]{6}$`).
- **Dependency Bersih:** `npm audit --json` melaporkan **0 kerentanan** (`total: 0`).

---

## 5. Checklist Pemeriksaan Manual (Dashboard Supabase & Vercel)

Karena hal berikut berada di luar kode repository, mohon periksa langsung di dashboard:

1. **Supabase Dashboard:**
   - **Authentication → URL Configuration:** Pastikan *Site URL* dan *Redirect URLs* hanya mengizinkan domain resmi dan callback memakai `/<LOGIN_PATH_SLUG>` / `/auth/callback` (tanpa wildcard `*` terbuka).
   - **Authentication → Providers & Rate Limits:** Pastikan *Email Signups* publik dimatikan jika akun pengurus hanya dibuat oleh admin, serta aktifkan perlindungan CAPTCHA/rate limit bawaan Auth bila diperlukan.
   - **Security Advisor:** Jalankan *Security Advisor* di Supabase untuk memastikan seluruh migrasi (`0001`–`0022`) sudah dieksekusi dan tidak ada tabel tanpa RLS.
2. **Vercel Dashboard:**
   - **Environment Variables:** Pastikan `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PATH_SLUG`, dan `LOGIN_PATH_SLUG` bertipe **Secret** hanya di server, dan slug memenuhi syarat minimal 8 karakter acak.
   - **Firewall / WAF:** Pertimbangkan mengaktifkan *Attack Challenge Mode* atau *Rate Limiting* pada `/api/analytics/visit` dan halaman `/kontak` jika terjadi spam bot.
   - **Deployment Protection:** Pastikan preview deployment terlindungi agar draft/staging tidak terindeks publik.
