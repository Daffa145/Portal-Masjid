# Panduan Deployment Portal Masjid (Vercel + Supabase)

## 1. Environment Variables di Vercel
Tambahkan variabel berikut di **Project Settings → Environment Variables** (target **Production**):

- `NEXT_PUBLIC_SUPABASE_URL` — URL project Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Anon/publishable key Supabase
- `SUPABASE_SERVICE_ROLE_KEY` — Service role key Supabase *(khusus server)*
- `NEXT_PUBLIC_SITE_URL` — URL domain production (contoh: `https://portal-masjid.vercel.app`)
- `ADMIN_PATH_SLUG` — Slug rahasia portal admin *(khusus server, JANGAN pakai `NEXT_PUBLIC_`)*
- `LOGIN_PATH_SLUG` — Slug rahasia halaman login *(khusus server, JANGAN pakai `NEXT_PUBLIC_`)*

### Syarat Validasi Slug Rahasia
- Hanya huruf kecil `a-z`, angka `0-9`, dan tanda hubung `-`
- Panjang minimal **8 karakter**
- Tidak boleh memakai kata umum: `admin`, `login`, `masuk`, `dashboard`, `panel`, `api`, `_next`, `wp-admin`, `cms`, `auth`
- `ADMIN_PATH_SLUG` dan `LOGIN_PATH_SLUG` **tidak boleh sama**
- Di production, jika salah satu kosong atau tidak valid, seluruh rute admin & login otomatis mengembalikan **404** (*fail closed*).

---

## 2. Konfigurasi Supabase Auth (Redirect URLs)
Di **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `https://<domain-anda>`
- **Redirect URLs**:
  - `https://<domain-anda>/auth/callback`
  - `https://<domain-anda>/<LOGIN_PATH_SLUG>`
  - `https://<domain-anda>/<ADMIN_PATH_SLUG>/**`
  - *(ganti `<LOGIN_PATH_SLUG>` dan `<ADMIN_PATH_SLUG>` sesuai nilai env Anda)*

---

## 3. Prosedur Mengganti / Merotasi Slug Rahasia
Jika suatu saat slug admin atau login perlu diganti:
1. Buka **Vercel Dashboard → Project → Settings → Environment Variables**.
2. Ubah nilai `ADMIN_PATH_SLUG` dan/atau `LOGIN_PATH_SLUG` dengan slug acak baru yang memenuhi syarat validasi.
3. Lakukan **Redeploy** pada deployment production terbaru agar environment variable baru aktif.
4. Perbarui **Redirect URLs** di Supabase Auth sesuai slug baru.
5. Informasikan alamat baru (`https://<domain-anda>/<LOGIN_PATH_SLUG>`) kepada pengurus yang berwenang. Bookmark lama otomatis akan mengembalikan **404**.
