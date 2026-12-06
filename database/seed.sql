-- ============================================================
-- Stockly - Database Seeder
-- Jalankan SETELAH schema.sql berhasil dibuat
-- ============================================================

USE stockly;

-- -----------------------------------------------------------
-- 1. KATEGORI (Master bersama, 10 kategori termasuk "Lainnya")
-- -----------------------------------------------------------
INSERT INTO KATEGORI (nama_kategori) VALUES
  ('Minuman'),
  ('Makanan Ringan'),
  ('Mie & Pasta'),
  ('Bumbu & Rempah'),
  ('Minyak & Lemak'),
  ('Susu & Produk Olahan'),
  ('Kebersihan & Perawatan'),
  ('Sembako Pokok'),
  ('Frozen Food'),
  ('Lainnya')
ON DUPLICATE KEY UPDATE nama_kategori = VALUES(nama_kategori);

-- -----------------------------------------------------------
-- 2. PENGGUNA – Akun contoh "Bu Siti"
--    kata_sandi: "siti1234" (bcrypt cost 12)
--    Hash: $2a$12$g6neqU8FEb7EkOmtywPV.eREmChGjAniS9y.V5KEicgGJiwt2s/6m
--    ambang_waspada = 30, ambang_mendesak = 7
-- -----------------------------------------------------------
INSERT INTO PENGGUNA
  (id_pengguna, nama_pengguna, email, kata_sandi, nama_toko, ambang_waspada, ambang_mendesak)
VALUES
  (
    1,
    'Bu Siti',
    'siti@tokomakmur.id',
    '$2a$12$g6neqU8FEb7EkOmtywPV.eREmChGjAniS9y.V5KEicgGJiwt2s/6m',
    'Toko Makmur',
    30,   -- peringatan Waspada 30 hari sebelum kedaluwarsa
    7     -- peringatan Mendesak 7 hari sebelum kedaluwarsa
  )
ON DUPLICATE KEY UPDATE
  nama_pengguna   = VALUES(nama_pengguna),
  kata_sandi      = VALUES(kata_sandi),
  nama_toko       = VALUES(nama_toko),
  ambang_waspada  = VALUES(ambang_waspada),
  ambang_mendesak = VALUES(ambang_mendesak);

-- -----------------------------------------------------------
-- 3. SUPPLIER contoh untuk Bu Siti
-- -----------------------------------------------------------
INSERT INTO SUPPLIER (id_supplier, id_pengguna, nama_supplier, kontak)
VALUES
  (1, 1, 'PT Sumber Rejeki', '081234567890'),
  (2, 1, 'UD Maju Bersama',  'maju@gmail.com')
ON DUPLICATE KEY UPDATE kontak = VALUES(kontak);

-- -----------------------------------------------------------
-- 4. PRODUK – Barcode uji EAN-13: 8991234567891 (Aqua 600ml)
--    Digit cek EAN-13 untuk 899123456789 adalah 1  ✓
-- -----------------------------------------------------------
INSERT INTO PRODUK (id_produk, id_pengguna, id_kategori, kode_barcode, nama_produk, satuan)
VALUES
  (1, 1, 1, '8991234567891', 'Aqua 600ml',           'pcs'),
  (2, 1, 2, '8990000000013', 'Chitato Original 68g', 'pcs'),
  (3, 1, 8, '8990000000020', 'Beras Premium 5kg',    'karung')
ON DUPLICATE KEY UPDATE
  nama_produk = VALUES(nama_produk),
  satuan      = VALUES(satuan);

-- -----------------------------------------------------------
-- 5. BATCH_STOK contoh (bervariasi: Mendesak, Waspada, Aman)
-- -----------------------------------------------------------
INSERT INTO BATCH_STOK
  (id_batch, id_produk, id_supplier, kode_batch, jumlah_stok, tgl_masuk, tgl_kadaluarsa)
VALUES
  -- Batch hampir kadaluarsa (< 7 hari dari hari ini) → Mendesak
  (1, 1, 1, 'BCH-0001', 18, CURDATE() - INTERVAL 20 DAY, CURDATE() + INTERVAL 5  DAY),
  -- Batch akan kadaluarsa 20 hari lagi → Waspada
  (2, 1, 1, 'BCH-0002', 48, CURDATE() - INTERVAL 10 DAY, CURDATE() + INTERVAL 20 DAY),
  -- Batch aman (> 30 hari) → Aman
  (3, 1, 2, 'BCH-0003', 48, CURDATE(),                   CURDATE() + INTERVAL 60 DAY),
  -- Batch Chitato
  (4, 2, 1, 'BCH-0004', 25, CURDATE() - INTERVAL 5 DAY,  CURDATE() + INTERVAL 3  DAY),
  -- Batch Beras
  (5, 3, 2, 'BCH-0005', 10, CURDATE(),                   CURDATE() + INTERVAL 90 DAY)
ON DUPLICATE KEY UPDATE
  jumlah_stok    = VALUES(jumlah_stok),
  tgl_kadaluarsa = VALUES(tgl_kadaluarsa);

-- -----------------------------------------------------------
-- 6. TINDAK_LANJUT contoh (riwayat pemotongan stok)
-- -----------------------------------------------------------
INSERT INTO TINDAK_LANJUT
  (id_tindakan, id_batch, jenis_tindakan, jumlah, stok_sisa, waktu_tindakan, catatan)
VALUES
  (1, 1, 'diskon',  6, 18, NOW() - INTERVAL 2 DAY, 'Diskon 20% mendekati kedaluwarsa'),
  (2, 4, 'dibuang', 5, 25, NOW() - INTERVAL 1 DAY, 'Kemasan rusak saat pengiriman')
ON DUPLICATE KEY UPDATE catatan = VALUES(catatan);

-- -----------------------------------------------------------
-- 7. NOTIFIKASI contoh (notifikasi yang dihasilkan sistem)
-- -----------------------------------------------------------
INSERT INTO NOTIFIKASI
  (id_notifikasi, id_batch, jenis_pengingat, waktu_notifikasi, status_baca)
VALUES
  (1, 1, 'mendesak', NOW() - INTERVAL 1 DAY, FALSE),
  (2, 2, 'waspada',  NOW(),                  FALSE)
ON DUPLICATE KEY UPDATE status_baca = VALUES(status_baca);
