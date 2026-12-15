# Rincian Modul Keuangan Masjid

Dokumen ini adalah spesifikasi detail modul keuangan untuk CMS masjid (Next.js + Supabase). Ringkasannya ada di `plan.md` bagian 9. Dokumen ini dipakai sebagai acuan prompt yang fokus pada fitur keuangan saja.

## 1. Ruang lingkup dan prinsip

1. Mencatat pemasukan, pengeluaran, dan perpindahan uang masjid.
2. Memisahkan uang berdasarkan **akun kas** (di mana uang berada) dan **dana** (untuk apa uang itu).
3. Memisahkan **dana umum** dari **dana terikat** (pembangunan, Ramadhan, dll).
4. Menampilkan **laporan ke publik** per bulan.
5. **Tanpa alur persetujuan.** Kontrol memakai log audit, void, dan tutup periode.
6. **Tidak ada hapus permanen** untuk transaksi.
7. Uang disimpan sebagai **bilangan bulat rupiah** (BIGINT), tidak memakai desimal.
8. Batas bulan memakai zona waktu masjid (default `Asia/Jakarta`), bukan UTC.

Di luar cakupan: zakat (penyaluran ke mustahik), qurban, anggaran, rekonsiliasi bank, inventaris aset, pembayaran online.

## 2. Peran dan izin

| Izin                   | Fungsi                                             |
| ---------------------- | -------------------------------------------------- |
| `finance.view`         | Melihat dashboard, transaksi, dan laporan internal |
| `finance.create`       | Membuat transaksi (masuk, keluar, transfer)        |
| `finance.edit`         | Mengubah transaksi pada periode terbuka            |
| `finance.void`         | Membatalkan transaksi dengan alasan                |
| `finance.export`       | Ekspor PDF/Excel                                   |
| `finance.manage_funds` | Kelola akun kas, dana, dan kategori                |
| `finance.close_period` | Menutup dan membuka kembali periode                |
| `finance.publish`      | Menerbitkan atau menarik laporan publik per bulan  |

Default: `super_admin` dan `bendahara` mendapat semuanya; `admin_konten` dan `editor` tidak mendapat izin keuangan kecuali diberikan lewat matriks RBAC. Izin ditegakkan di server dan di RLS.

## 3. Data master

### 3.1 Akun kas

- Contoh: Kas Tunai, Bank [nama], dompet digital.
- Field: nama, jenis (tunai/bank/lainnya), nama bank, nomor rekening (opsional, tidak ditampilkan di laporan publik), saldo awal, tanggal saldo awal, status aktif, urutan.
- Aturan: nama unik; akun yang sudah punya transaksi **tidak boleh dihapus**, hanya dinonaktifkan; akun nonaktif tidak muncul di form transaksi baru tetapi riwayat tetap utuh.

### 3.2 Dana

- Seed awal: **Dana Umum (Operasional)** bertipe `umum`, tidak bisa dihapus atau dinonaktifkan.
- Dana terikat (tipe `terikat`): contoh Dana Pembangunan, Dana Ramadhan, Dana Anak Yatim.
- Field: nama, tipe (umum/terikat), deskripsi peruntukan, target (opsional), status aktif, tanggal dibuat, urutan.
- Aturan: nama unik; dana ditutup hanya bila saldonya 0 (sisa dipindahkan dulu lewat transfer dana); dana tertutup tidak muncul di form baru tetapi riwayat tetap utuh.
- Tampilan progres terhadap target (opsional) di dashboard dan laporan publik.

### 3.3 Kategori

- Dua jenis: pemasukan dan pengeluaran.
- Seed pemasukan: Infaq Jumat, Donasi Umum, Donasi Kegiatan, Wakaf, Hasil Usaha, Saldo Awal, Lainnya.
- Seed pengeluaran: Listrik dan Air, Honor dan Gaji, Kebersihan, Perawatan, Kegiatan, Pembangunan, Operasional, Lainnya.
- Field: nama, jenis, status aktif, urutan.
- Kategori **Saldo Awal** bersifat sistem: hanya dipakai untuk memasukkan saldo awal per akun dan dana.
- Kategori yang sudah dipakai tidak bisa dihapus, hanya dinonaktifkan.

## 4. Transaksi

### 4.1 Struktur

Setiap baris transaksi punya: `id`, `nomor`, `tanggal` (tanggal kejadian), `arah` (masuk/keluar), `jenis` (pemasukan, pengeluaran, transfer_dana, transfer_akun, saldo_awal), `akun_id`, `dana_id`, `kategori_id`, `jumlah` (> 0), `keterangan_internal`, `keterangan_publik` (opsional), `donatur_nama` (opsional), `donatur_tampil_publik` (boolean, default false), `transfer_group_id` (untuk transfer), `status` (aktif/void), `void_alasan`, `void_oleh`, `void_pada`, `dibuat_oleh`, `dibuat_pada`, `diubah_oleh`, `diubah_pada`.

### 4.2 Nomor transaksi

Format otomatis per bulan dan per jenis: `KM-202612-0001` (kas masuk), `KK-` (kas keluar), `TD-` (transfer dana), `TA-` (transfer akun), `SA-` (saldo awal). Dibuat oleh fungsi database agar tidak bentrok saat input bersamaan.

### 4.3 Pemasukan

- Input: tanggal, akun, dana, kategori, jumlah, donatur (opsional), keterangan, bukti (opsional).
- Efek: saldo akun dan saldo dana bertambah.
- Donatur kosong atau tidak diizinkan tampil, ditampilkan **"Hamba Allah"** di publik.

### 4.4 Pengeluaran

- Input: tanggal, akun, dana, kategori, jumlah, keterangan, bukti (dianjurkan; tampilkan peringatan jika kosong, tidak memblokir).
- Efek: saldo akun dan saldo dana berkurang.
- **Validasi saldo:** pengeluaran ditolak jika membuat saldo **dana** atau saldo **akun** negatif pada tanggal transaksi atau pada tanggal-tanggal sesudahnya (periksa saldo berjalan, bukan hanya saldo saat ini).

### 4.5 Transfer antar dana

- Memindahkan peruntukan uang tanpa mengubah lokasinya (akun sama).
- Input: tanggal, akun, dana asal, dana tujuan, jumlah, **alasan wajib**.
- Dibuat sebagai **dua baris terhubung** (keluar dari dana asal, masuk ke dana tujuan) dalam satu transaksi database, dengan `transfer_group_id` yang sama.
- Validasi: dana asal tidak boleh menjadi negatif; dana asal dan tujuan harus berbeda.
- Tampil di laporan internal dan publik (nama dana, jumlah, alasan singkat).

### 4.6 Transfer antar akun kas

- Memindahkan uang antar tempat (misalnya tunai ke bank) tanpa mengubah dana.
- Input: tanggal, akun asal, akun tujuan, dana, jumlah, keterangan.
- Dua baris terhubung dalam satu transaksi database; akun asal tidak boleh negatif.

### 4.7 Saldo awal

- Diinput sekali per kombinasi akun dan dana saat mulai memakai sistem, dengan kategori Saldo Awal.
- Tanggal saldo awal tidak boleh lebih baru dari transaksi pertama pada kombinasi tersebut.

### 4.8 Bukti transaksi

- Format: JPG, PNG, WebP, PDF; maksimal 5 MB per file; maksimal 3 file per transaksi.
- Kompres gambar di sisi klien sebelum unggah.
- Disimpan di bucket **privat** `finance-attachments` dengan path `finance/{tahun}/{bulan}/{transaksi_id}/{uuid}.{ext}`.
- Diakses lewat signed URL berumur pendek, hanya untuk pemegang `finance.view`.
- Bukti **tidak pernah** ditampilkan di halaman publik.

### 4.9 Validasi umum

- Jumlah bilangan bulat > 0 dan ada batas atas wajar (mis. 100 miliar).
- Tanggal tidak boleh di masa depan dan tidak boleh di periode yang sudah ditutup.
- Akun, dana, dan kategori harus aktif dan sesuai jenis transaksi.
- Perlindungan klik ganda: kunci idempotensi (idempotency key) per pengiriman form.
- Konkurensi: operasi yang memengaruhi saldo memakai transaksi database dengan penguncian (mis. `SELECT ... FOR UPDATE` atau advisory lock per dana/akun).

## 5. Perhitungan saldo

- **Saldo** = jumlah baris berstatus `aktif` dengan arah masuk dikurangi arah keluar, dikelompokkan per akun, per dana, atau per kombinasi.
- Baris `void` tidak dihitung.
- Karena setiap baris punya akun dan dana, **total semua akun selalu sama dengan total semua dana**. Tetap sediakan halaman _Pemeriksaan Integritas_ yang membandingkan keduanya dan mendeteksi transfer yatim (hanya satu dari dua baris).
- Saldo awal bulan = saldo akhir bulan sebelumnya.
- Gunakan view atau fungsi SQL untuk saldo agar konsisten di dashboard, laporan, dan ekspor.

## 6. Koreksi: ubah dan void

### 6.1 Ubah transaksi

- Hanya pada periode **terbuka** dan oleh pemegang `finance.edit`.
- Perubahan jumlah, akun, dana, atau tanggal memicu validasi saldo ulang.
- Transfer diubah sebagai satu kesatuan (kedua baris).
- Setiap perubahan mencatat nilai **sebelum dan sesudah** di log audit.

### 6.2 Void (batal)

- Oleh pemegang `finance.void`, **alasan wajib**.
- Status menjadi `void`, tidak dihitung di saldo, tetap tampil di riwayat dengan tanda coret.
- Void ditolak bila membuat saldo dana atau akun negatif (contoh: membatalkan pemasukan yang dananya sudah terpakai).
- Void transfer membatalkan kedua baris sekaligus.
- Tidak ada fitur hapus permanen dan tidak ada "un-void"; koreksi dengan membuat transaksi baru.

## 7. Periode

- Satu baris `finance_periods` per bulan: `bulan` (YYYY-MM), `status` (terbuka/ditutup), `ditutup_oleh`, `ditutup_pada`, `diterbitkan` (boolean), `diterbitkan_oleh`, `diterbitkan_pada`.
- **Tutup periode:** pemegang `finance.close_period`; bulan sebelumnya harus sudah ditutup (berurutan); setelah ditutup tidak ada tambah, ubah, atau void pada bulan itu.
- **Buka kembali:** pemegang `finance.close_period`, alasan wajib, dicatat di log, dan menarik status terbit laporan bulan itu sampai diterbitkan ulang.
- Saat tutup, simpan **snapshot ringkasan** (saldo awal, total masuk, total keluar, saldo akhir per akun dan dana) agar laporan publik stabil dan cepat.
- Peringatan di dashboard jika ada bulan lampau yang belum ditutup.

## 8. Laporan internal (pengurus)

| Laporan                | Isi                                                           |
| ---------------------- | ------------------------------------------------------------- |
| Buku kas per akun      | Transaksi berurutan dengan saldo berjalan                     |
| Buku dana per dana     | Transaksi berurutan dengan saldo berjalan per dana            |
| Ringkasan bulanan      | Saldo awal, masuk, keluar, saldo akhir; per akun dan per dana |
| Rincian per kategori   | Total per kategori pemasukan dan pengeluaran                  |
| Rekap tahunan          | 12 bulan, total per kategori dan per dana                     |
| Pemeriksaan integritas | Akun vs dana, transfer yatim, bulan belum ditutup             |

Filter: rentang tanggal, jenis, akun, dana, kategori, status (aktif/void), pencarian teks, dan pagination.

## 9. Laporan publik

- Halaman `/laporan-keuangan` (daftar bulan yang diterbitkan) dan `/laporan-keuangan/[YYYY-MM]`.
- Isi per bulan:
  - Saldo awal, total pemasukan, total pengeluaran, saldo akhir
  - **Rincian per dana** (umum dan setiap dana terikat, masing-masing dengan saldo awal, masuk, keluar, saldo akhir)
  - Rincian per kategori
  - Grafik sederhana (pemasukan vs pengeluaran, komposisi kategori)
  - Daftar transaksi: tanggal, kategori, keterangan publik, jumlah, dan nama dana
  - Transfer antar dana tampil dengan alasan singkat
- **Tidak ditampilkan:** bukti, nomor rekening, keterangan internal, nama pembuat transaksi, dan transaksi `void` (cukup catatan bahwa ada pembatalan bila perlu).
- Nama donatur tampil hanya bila `donatur_tampil_publik` dicentang; selain itu "Hamba Allah".
- Bulan tampil hanya jika `diterbitkan = true` (default disarankan: hanya bulan yang sudah ditutup).
- Data publik **tidak** dibaca langsung dari tabel oleh pengunjung; gunakan view atau fungsi `SECURITY DEFINER` yang hanya mengembalikan data ringkas bulan terbit.
- SEO: judul, deskripsi, dan cache (ISR) dengan revalidasi saat laporan diterbitkan.

## 10. Ekspor

- PDF dan Excel untuk: ringkasan bulanan, buku kas per akun, buku dana, dan rekap tahunan.
- PDF memakai **kop masjid** dari slot logo `document` dan identitas masjid.
- Excel berisi sheet ringkasan dan sheet transaksi, angka sebagai angka (bukan teks).
- Hanya pemegang `finance.export`; setiap ekspor dicatat di log.

## 11. Halaman admin

| Route                            | Isi                                                                                                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/admin/keuangan`                | Dashboard: saldo total, saldo per akun, saldo per dana (dengan progres target), masuk dan keluar bulan ini, grafik 6-12 bulan, transaksi terbaru, status periode, peringatan |
| `/admin/keuangan/transaksi`      | Daftar, filter, dan pencarian transaksi                                                                                                                                      |
| `/admin/keuangan/transaksi/baru` | Form dengan pilihan jenis: pemasukan, pengeluaran, transfer dana, transfer akun                                                                                              |
| `/admin/keuangan/transaksi/[id]` | Detail, bukti, riwayat perubahan, tombol ubah dan void                                                                                                                       |
| `/admin/keuangan/akun`           | Kelola akun kas                                                                                                                                                              |
| `/admin/keuangan/dana`           | Kelola dana dan target                                                                                                                                                       |
| `/admin/keuangan/kategori`       | Kelola kategori                                                                                                                                                              |
| `/admin/keuangan/periode`        | Tutup, buka kembali, dan terbitkan periode                                                                                                                                   |
| `/admin/keuangan/laporan`        | Laporan internal dan ekspor                                                                                                                                                  |
| `/admin/keuangan/integritas`     | Pemeriksaan integritas                                                                                                                                                       |

Menu dan tombol hanya tampil sesuai izin, tetapi keamanan tetap ditegakkan di server.

Kualitas UI: form cepat dipakai di HP (input angka dengan pemisah ribuan, pilihan dana dan akun jelas, tombol kamera untuk foto nota), tampil jelas saldo dana yang dipilih sebelum menyimpan, dan konfirmasi untuk void dan tutup periode. Mendukung light dan dark mode.

## 12. Skema database (garis besar)

| Tabel                  | Kolom utama                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `finance_accounts`     | id, name, type, bank_name, account_number, is_active, sort_order                                |
| `finance_funds`        | id, name, type (umum/terikat), description, target_amount, is_active, sort_order                |
| `finance_categories`   | id, name, kind (masuk/keluar), is_system, is_active, sort_order                                 |
| `finance_transactions` | kolom pada bagian 4.1; `amount BIGINT CHECK (amount > 0)`                                       |
| `finance_attachments`  | id, transaction_id, file_path, mime, size, uploaded_by, created_at                              |
| `finance_periods`      | month, status, closed_by, closed_at, is_published, published_by, published_at, snapshot (JSONB) |
| `finance_sequences`    | prefix, month, last_number (untuk nomor transaksi)                                              |

Fungsi dan view yang disarankan:

- `finance_create_transaction(...)`, `finance_create_fund_transfer(...)`, `finance_create_account_transfer(...)`, `finance_void_transaction(...)`, `finance_update_transaction(...)`: semua atomik, memeriksa izin, periode, dan saldo.
- `finance_balances(as_of date)` untuk saldo per akun dan per dana.
- `finance_close_period(month)` dan `finance_reopen_period(month, reason)`.
- `public_finance_report(month)` (SECURITY DEFINER) untuk data publik.

Constraint penting: `amount > 0`; transfer harus memiliki tepat dua baris; transaksi tidak boleh pada periode ditutup; tidak ada perintah DELETE untuk `finance_transactions` (cabut hak DELETE dan tolak lewat trigger).

## 13. Keamanan

- RLS aktif di semua tabel keuangan; kebijakan memakai `has_permission(auth.uid(), 'finance.xxx')`.
- Pengunjung anonim tidak punya akses langsung ke tabel keuangan, hanya ke fungsi laporan publik.
- Semua Server Action memanggil `requirePermission()` sebelum bekerja.
- Bucket bukti privat; signed URL berumur pendek.
- Rate limit pada aksi tulis dan ekspor.
- Validasi input di server (mis. dengan Zod) selain di klien.
- Jangan pernah mencatat data sensitif ke log aplikasi.

## 14. Log audit

Catat ke `activity_logs`: pembuatan, perubahan (nilai sebelum dan sesudah), void (dengan alasan), tutup dan buka periode, terbit atau tarik laporan, perubahan master data, dan ekspor. Setiap entri memuat pelaku, waktu, entitas, dan aksi. Log tidak bisa diubah atau dihapus lewat aplikasi.

## 15. Kasus tepi yang harus ditangani

- Input bersamaan oleh dua bendahara pada dana yang sama (penguncian).
- Klik ganda atau refresh saat mengirim form (idempotensi).
- Transaksi dengan tanggal mundur yang membuat saldo negatif pada tanggal setelahnya.
- Void pemasukan yang dananya sudah dipakai.
- Menutup dana yang masih ada saldo.
- Menonaktifkan akun, dana, atau kategori yang masih dipakai transaksi lama.
- Membuka kembali periode yang sudah diterbitkan.
- Pergantian bulan di sekitar tengah malam (zona waktu masjid).
- Unggah bukti gagal setelah transaksi tersimpan (transaksi tetap sah, bukti bisa ditambahkan kemudian).

## 16. Kriteria penerimaan (pengujian)

1. Pemasukan menambah saldo akun dan dana yang dipilih.
2. Pengeluaran melebihi saldo dana ditolak, meskipun saldo akun mencukupi.
3. Transfer antar dana mengubah saldo dana tanpa mengubah saldo akun; kedua baris selalu konsisten.
4. Void menghapus efek transaksi dari saldo, tetapi riwayat tetap ada; void yang membuat saldo negatif ditolak.
5. Transaksi pada periode ditutup ditolak untuk tambah, ubah, dan void.
6. Pengguna tanpa izin tidak bisa mengakses fungsi terkait, baik lewat UI maupun langsung ke API atau database (diuji untuk setiap izin).
7. Pengunjung anonim hanya melihat laporan bulan yang diterbitkan, tanpa bukti dan data internal.
8. Nama donatur tidak tampil publik kecuali diizinkan.
9. Total saldo akun sama dengan total saldo dana pada semua skenario uji.
10. Ekspor PDF dan Excel berisi angka yang sama dengan layar.
11. Input bersamaan tidak menghasilkan saldo negatif atau nomor ganda.
12. Tampilan benar di HP, desktop, light dan dark mode.

## 17. Urutan pengerjaan

| Sub-tahap | Isi                                                                 |
| --------- | ------------------------------------------------------------------- |
| 6.1       | Skema, seed, fungsi saldo, RLS, izin RBAC baru                      |
| 6.2       | CRUD akun kas, dana, dan kategori                                   |
| 6.3       | Pemasukan dan pengeluaran, termasuk validasi saldo dan unggah bukti |
| 6.4       | Transfer antar dana dan antar akun, serta saldo awal                |
| 6.5       | Ubah, void, nomor transaksi, dan log audit                          |
| 6.6       | Periode: tutup, buka kembali, dan snapshot                          |
| 6.7       | Dashboard dan laporan internal, serta pemeriksaan integritas        |
| 6.8       | Halaman laporan publik dan alur terbit                              |
| 6.9       | Ekspor PDF dan Excel                                                |
| 6.10      | Pengujian menyeluruh dan perapian                                   |

Kerjakan satu sub-tahap lalu minta konfirmasi sebelum lanjut.
