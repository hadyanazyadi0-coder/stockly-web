# Stockly Web - Sistem Pemantauan Tanggal Kedaluwarsa Sembako

> **Mata Kuliah:** Basis Data dan Penelusuran Data  
> **Dosen Pengampu:** Dina Eka Putri, S.Si., M.Si. & Laila Fathiyaturrahmi, M.Stat.  
> **Kelompok 5:**
> 1. Elisa Zahra Mandya Putri (G1F02510024)
> 2. Hadyan Azyadi (G1F02510050)
> 3. Shibgatullah Najiya Labiba (G1F02510058)

Aplikasi web berbasis DBMS MySQL dan Next.js (App Router) untuk membantu pengelola toko sembako (**persona: Bu Siti - Toko Makmur**) memantau tanggal kedaluwarsa produk per batch kardus, scan barcode EAN-13, pengingat H-30 & H-7, serta pencatatan riwayat tindak lanjut (diskon, retur, dibuang).

---

## 🛠️ Stack Teknologi

- **Frontend & Fullstack:** Next.js 15 (App Router, React 19)
- **Styling:** Tailwind CSS, PostCSS, Lucide Icons
- **Bahasa:** TypeScript (Strict Mode)
- **Database:** MySQL 8.0.16+ (InnoDB, UTF-8 MB4)
- **Driver Database:** `mysql2/promise` dengan Connection Pool
- **Keamanan:** Hash sandi akun dengan `bcryptjs` (cost factor 12)

---

## 🗄️ 1. Struktur Database (8 Tabel ERD Final)

File skema utama tersedia di [`database/schema.sql`](file:///c:/Users/ACER/OneDrive/Semester%203/stockly-web/database/schema.sql) lengkap dengan:
1. **`PENGGUNA`**: Identitas akun toko (`id_pengguna` PK, `email` UNIQUE, `kata_sandi` hash, `nama_toko`, `ambang_waspada`, `ambang_mendesak`).  
   - *CHECK:* `(ambang_mendesak >= 1 AND ambang_waspada > ambang_mendesak)`.
2. **`KATEGORI`**: Master kategori global (`id_kategori` PK, `nama_kategori` UNIQUE).
3. **`PRODUK`**: Produk toko (`id_produk` PK, `kode_barcode` VARCHAR(14), `nama_produk`, `satuan`).  
   - *FK:* `id_pengguna` (ON DELETE RESTRICT ON UPDATE CASCADE)  
   - *FK:* `id_kategori` (ON DELETE RESTRICT ON UPDATE CASCADE)  
   - *UNIQUE:* `(id_pengguna, kode_barcode)`  
   - *CHECK:* `(CHAR_LENGTH(kode_barcode) BETWEEN 13 AND 14)`
4. **`SUPPLIER`**: Pemasok kardus (`id_supplier` PK, `nama_supplier`, `kontak`).  
   - *FK:* `id_pengguna` (ON DELETE RESTRICT ON UPDATE CASCADE)  
   - *UNIQUE:* `(id_pengguna, nama_supplier)`
5. **`BATCH_STOK`**: Satu kardus = satu batch (`id_batch` PK, `kode_batch` BCH-nnnn UNIQUE, `jumlah_stok`, `tgl_masuk`, `tgl_kadaluarsa`).  
   - *FK:* `id_produk` (ON DELETE RESTRICT ON UPDATE CASCADE)  
   - *FK:* `id_supplier` (ON DELETE SET NULL ON UPDATE CASCADE - nullable)  
   - *CHECK:* `(jumlah_stok >= 0)`  
   - *CHECK:* `(tgl_kadaluarsa >= tgl_masuk)`
6. **`TINDAK_LANJUT`**: Riwayat eksekusi stok (`id_tindakan` PK, `jenis_tindakan` ENUM('diskon','retur','dibuang'), `jumlah`, `stok_sisa`, `waktu_tindakan`, `catatan`).  
   - *FK:* `id_batch` (ON DELETE RESTRICT ON UPDATE CASCADE)  
   - *CHECK:* `(jumlah >= 1)`  
   - *CHECK:* `(stok_sisa >= 0)`
7. **`NOTIFIKASI`**: Notifikasi per batch per level (`id_notifikasi` PK, `jenis_pengingat` ENUM('waspada','mendesak','kadaluarsa'), `waktu_notifikasi`, `status_baca`).  
   - *FK:* `id_batch` (ON DELETE CASCADE ON UPDATE CASCADE)  
   - *UNIQUE:* `(id_batch, jenis_pengingat)`
8. **`TOKEN_RESET_SANDI`**: Token pemulihan kata sandi (`id_token` PK, `token_hash` VARCHAR(64) UNIQUE, `waktu_dibuat`, `waktu_kadaluarsa`, `status_terpakai`).  
   - *FK:* `id_pengguna` (ON DELETE CASCADE ON UPDATE CASCADE)  
   - *CHECK:* `(waktu_kadaluarsa > waktu_dibuat)`

---

## 🌱 2. Script Seeder

Data seeder tersedia dalam 2 format:
1. **Script SQL Otomatis:** [`database/seed.sql`](file:///c:/Users/ACER/OneDrive/Semester%203/stockly-web/database/seed.sql)
2. **Script Node.js Terintegrasi:** [`scripts/run-seed.mjs`](file:///c:/Users/ACER/OneDrive/Semester%203/stockly-web/scripts/run-seed.mjs) (dijalankan lewat `npm run db:seed`)

### Data yang Diisi:
- **10 Kategori Master:** Minuman, Makanan Ringan, Mie & Pasta, Bumbu & Rempah, Minyak & Lemak, Susu & Produk Olahan, Kebersihan & Perawatan, Sembako Pokok, Frozen Food, Lainnya.
- **Akun Bu Siti:**
  - Email: `siti@tokomakmur.id`
  - Password Asli: `siti1234` (Tersimpan sebagai hash bcrypt cost 12: `$2a$12$g6neqU8FEb7EkOmtywPV.eREmChGjAniS9y.V5KEicgGJiwt2s/6m`)
  - Toko: Toko Makmur
  - Ambang: Waspada H-30, Mendesak H-7
- **Barcode Uji Spesifikasi:**
  - `8991234567891` (Aqua 600ml) — Digit cek = 1 (Luhn mod 10 valid)
  - `8990000000013` (Chitato Original 68g)
  - `8990000000020` (Beras Premium 5kg)
- **Batch Stok Contoh:**
  - `BCH-0001` (Sisa 5 hari lagi → Mendesak)
  - `BCH-0002` (Sisa 20 hari lagi → Waspada)
  - `BCH-0003` (Sisa 60 hari lagi → Aman)
  - `BCH-0004` (Sisa 3 hari lagi → Mendesak)
  - `BCH-0005` (Sisa 90 hari lagi → Aman)
- **Tindak Lanjut & Notifikasi Contoh.**

---

## 🧩 3. Helper Bisnis & Validasi

1. **[`src/lib/validasi-ean13.ts`](file:///c:/Users/ACER/OneDrive/Semester%203/stockly-web/src/lib/validasi-ean13.ts):**
   - `hitungCheckDigitEAN13(digits12)`: Menghitung digit ke-13 berdasarkan bobot ganjil × 1 dan genap × 3 modulo 10.
   - `validasiEAN13(barcode)`: Memvalidasi 13 digit angka barcode.
   - `validasiBarcode(barcode)`: Mendukung identifikasi format EAN-13 (13 digit) dan ITF-14 (14 digit).

2. **[`src/lib/kalkulasi-status.ts`](file:///c:/Users/ACER/OneDrive/Semester%203/stockly-web/src/lib/kalkulasi-status.ts):**
   - Menghitung status batch secara dinamis (tanpa menyimpan status statis di database untuk mencegah data basi):
     - `habis`: jika `jumlah_stok <= 0` (Urgensi 5)
     - `kadaluarsa`: jika `sisa_hari < 0` (Urgensi 1, perlu tindakan)
     - `mendesak`: jika `0 <= sisa_hari <= ambang_mendesak` (Urgensi 2, H-7)
     - `waspada`: jika `ambang_mendesak < sisa_hari <= ambang_waspada` (Urgensi 3, H-30)
     - `aman`: jika `sisa_hari > ambang_waspada` (Urgensi 4)

3. **[`src/lib/notifikasi-otomatis.ts`](file:///c:/Users/ACER/OneDrive/Semester%203/stockly-web/src/lib/notifikasi-otomatis.ts):**
   - Implementasi Fitur 21 (Pembuatan Notifikasi Otomatis di latar belakang saat login atau memuat Beranda/Pengingat).
   - Mematuhi aturan level tertinggi saja (tidak membuat notifikasi ganda sekaligus).
   - Dilengkapi throttling 5 menit per sesi toko agar tidak membebani database.

---

## 🚀 Cara Menjalankan

### Menjalankan Unit Test (31 Test Lulus)
```bash
npm run test
```

### Menjalankan Seeder Database ke MySQL
Pastikan MySQL Anda berjalan, sesuaikan kredensial di `.env`, lalu jalankan:
```bash
npm run db:seed
```

### Menjalankan Aplikasi Web Next.js
```bash
npm run dev
```
Buka browser pada `http://localhost:3000`.
