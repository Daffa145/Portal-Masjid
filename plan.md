# Plan: Portal CMS Website Masjid

## 1. Tujuan

Pengurus masjid yang tidak teknis dapat mengelola isi website sendiri (berita, pengumuman, kegiatan, jadwal sholat, galeri, info donasi), termasuk **mengunggah logo untuk setiap tempat logo dipakai** dan **mengatur hak akses (RBAC) sendiri oleh Super Admin**, tanpa mengubah kode.

## 2. Stack

- Next.js (App Router, TypeScript) + Tailwind CSS
- Supabase: PostgreSQL, Auth, Storage
- Peta: Leaflet (atau MapLibre) untuk pemilih titik koordinat
- Deploy: GitHub → Vercel
- Halaman publik memakai ISR/caching agar cepat

## 3. Tampilan dan tema

- **Dua mode: Light dan Dark.** Default mengikuti pengaturan perangkat, pengunjung bisa mengganti lewat tombol, pilihan disimpan.
- **Konsep: website masjid yang bersih (clean).** Banyak ruang kosong, tipografi jelas, kartu sederhana, tanpa elemen ramai.
- **Light mode:** latar putih/gading, teks gelap, aksen hijau zamrud tua dengan sentuhan emas lembut.
- **Dark mode:** latar hijau/biru gelap kehitaman (bukan hitam pekat), teks terang, aksen yang sama dengan kontras terjaga.
- Semua warna berupa design token (CSS variables) agar mudah diganti dari satu tempat.
- Kontras minimal WCAG AA, ukuran huruf nyaman untuk semua usia, mobile-first.
- Portal admin memakai gaya bersih yang sama (light dan dark).

## 4. Role dan RBAC

Role awal:

| Role           | Gambaran                                                                |
| -------------- | ----------------------------------------------------------------------- |
| `super_admin`  | Akses penuh, termasuk kelola RBAC, pengguna, logo, dan pengaturan situs |
| `admin_konten` | Berita, pengumuman, kegiatan, galeri, halaman, info donasi              |
| `bendahara`    | Info rekening/QRIS dan data keuangan yang diizinkan                     |
| `editor`       | Menulis draf, tidak dapat menerbitkan                                   |
| `publik`       | Pengunjung tanpa login (tidak disimpan sebagai akun)                    |

**RBAC dinamis, diatur Super Admin:**

- Halaman _Manajemen Role dan Hak Akses_ berisi **matriks** role × izin (centang/hapus centang).
- Super Admin dapat membuat role baru, mengubah nama, mengatur izin, dan menetapkan role ke pengguna.
- Izin berbentuk `modul.aksi`, contoh: `posts.create`, `posts.publish`, `announcements.manage`, `events.manage`, `gallery.manage`, `donation.manage`, `logos.manage`, `settings.manage`, `prayer.manage`, `users.manage`, `rbac.manage`.
- Perlindungan: role `super_admin` tidak dapat dihapus atau dikurangi izinnya, dan selalu ada minimal satu Super Admin aktif.
- Penegakan di dua lapis: **server** (setiap Server Action/Route Handler memeriksa izin) dan **database** (RLS memakai fungsi `has_permission()`).
- Setiap perubahan role/izin dicatat di log aktivitas.
- Menu admin hanya menampilkan item yang diizinkan, tetapi keamanan tidak bergantung pada UI.

## 5. Modul

### Website publik

Beranda, profil dan sejarah, jadwal sholat, kegiatan dan kajian, berita/artikel, pengumuman, galeri, info donasi (rekening dan QRIS), struktur pengurus, kontak dan peta lokasi.

### Portal admin

Dashboard ringkas, kelola konten (draf, terbitkan, jadwalkan), pustaka media, menu dan halaman statis, **pengaturan situs (identitas dan logo)**, pengaturan jadwal sholat, info donasi, **manajemen role dan hak akses**, kelola pengguna, log aktivitas.

## 6. Manajemen logo (setiap penempatan = satu slot)

Prinsip: **setiap tempat logo dipakai di website atau portal punya slot dan field upload sendiri** di _Pengaturan Situs > Logo_.

Cara menjaga tidak ada tempat yang terlewat:

- Semua slot didaftarkan di satu **registry** di kode (key, label, lokasi pemakaian, ukuran/rasio, tipe file yang diizinkan).
- Halaman admin membuat kartu upload **otomatis dari registry**.
- Logo hanya ditampilkan lewat komponen `<SiteLogo slot="..." />`, sehingga penempatan baru wajib mendaftarkan slotnya.

Daftar slot awal (masing-masing punya varian **light** dan **dark** bila relevan):

| Slot                         | Lokasi                                     |
| ---------------------------- | ------------------------------------------ |
| `header` (light/dark)        | Navbar website                             |
| `header_mobile` (light/dark) | Menu mobile                                |
| `footer` (light/dark)        | Footer website                             |
| `login` (light/dark)         | Halaman login admin                        |
| `sidebar_admin` (light/dark) | Sidebar portal admin                       |
| `splash`                     | Layar loading/pembuka                      |
| `favicon`                    | Tab browser (persegi, min. 512×512)        |
| `app_icon`                   | Ikon PWA/layar utama (512×512)             |
| `og_image`                   | Pratinjau link WhatsApp/sosmed (±1200×630) |
| `document`                   | Kop laporan/cetakan (resolusi tinggi)      |

Perilaku tiap slot: upload dengan pratinjau dan crop, validasi tipe (PNG, JPG, WebP, SVG), ukuran, dan dimensi; teks alternatif (alt); tombol Ganti dan Hapus; simpan di Supabase Storage; **fallback** ke slot induk (varian dark kosong memakai varian light, slot kosong memakai `header`); SVG disanitasi di server.

## 7. Jadwal sholat otomatis

- Sumber utama: API Aladhan, metode 20 (Kemenag RI), berdasarkan koordinat.
- **Koordinat diinput lewat admin dengan peta:** admin mengklik atau menggeser penanda (marker) di peta untuk menitikkan lokasi masjid; kolom latitude/longitude terisi otomatis dan tetap bisa diedit manual. Opsional pencarian alamat.
- Zona waktu (WIB/WITA/WIT) dipilih admin, dengan saran otomatis dari lokasi.
- Endpoint `calendar` mengambil satu bulan penuh; cron bulanan (Vercel Cron) mengambil bulan berikutnya dan menyimpan ke `prayer_times`.
- Website membaca dari database, bukan memanggil API tiap kunjungan.
- Admin mengatur koreksi menit per waktu (ihtiyat) dan selisih iqamah; jam dapat diubah manual dan tidak tertimpa sinkronisasi.
- Cadangan: tampilkan data terakhir jika API gagal, ada retry, dan notifikasi ke admin.
- Tampilan: jadwal hari ini, hitung mundur sholat berikutnya, dan iqamah.
- Koordinat yang sama dipakai untuk peta lokasi di halaman kontak.
- Verifikasi beberapa hari pertama dengan jadwal resmi.

## 8. Info donasi (tanpa pembayaran online)

- Hanya **informasi**: daftar rekening (nama bank, nomor rekening, atas nama, keterangan) dan **gambar QRIS**.
- Diinput dan diubah oleh Super Admin, Admin Konten, atau role lain yang diberi izin `donation.manage`.
- Tampilan publik: kartu rekening dengan tombol **salin nomor rekening**, gambar QRIS yang dapat diperbesar dan diunduh.
- Tidak ada pemrosesan pembayaran atau penyimpanan data donatur.

## 9. Rancangan data (garis besar)

`profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `site_settings`, `site_logos` (slot_key, variant, file_path, alt_text, width, height, mime, updated_by, updated_at), `prayer_settings` (lat, lng, timezone, method, koreksi, iqamah), `prayer_times`, `donation_accounts`, `donation_qris`, `posts`, `announcements`, `events`, `gallery`, `board_members`, `pages`, `menus`, `activity_logs`.

## 10. Keamanan dan kualitas

- Row Level Security di semua tabel; semua aksi admin diverifikasi di server (`getUser()` dan pengecekan izin).
- Bucket logo dan QRIS dapat dibaca publik; tulis hanya role dengan izin terkait.
- Upload aman: whitelist tipe file, batas ukuran, ganti nama file, sanitasi SVG.
- Login dengan rate limit; halaman admin `noindex`; security headers.
- Backup berkala dan log aktivitas.
- Optimasi gambar, SEO dasar (meta, sitemap), responsif di HP.

## 11. Tahapan

| Tahap               | Isi                                                                                |
| ------------------- | ---------------------------------------------------------------------------------- |
| 1. Fondasi          | Struktur project, tema light/dark, auth, **RBAC dinamis**, layout publik dan admin |
| 2. Pengaturan situs | Identitas masjid dan **modul logo (registry semua slot)**                          |
| 3. Konten inti      | Berita, pengumuman, kegiatan, profil, pengurus                                     |
| 4. Fitur masjid     | Jadwal sholat otomatis, **pemilih titik koordinat di peta**, galeri, kontak        |
| 5. Info donasi      | Rekening dan QRIS                                                                  |
| 6. Penyempurnaan    | SEO, performa, uji keamanan, panduan pengguna                                      |
| 7. Peluncuran       | Domain, deploy, pelatihan pengurus                                                 |

## 12. Keputusan

Sudah ditetapkan: role (5 role + RBAC dinamis), tema light/dark bergaya clean, slot logo per penempatan, koordinat lewat peta di admin, donasi hanya rekening dan QRIS.

Masih terbuka:

- [ ] Apakah laporan keuangan (pemasukan/pengeluaran) tetap diperlukan, atau cukup info donasi?
- [ ] Nama masjid dan preferensi warna aksen (default: hijau zamrud + emas lembut)
- [ ] Domain dan hosting
