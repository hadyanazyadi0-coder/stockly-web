-- ============================================================
-- Stockly - Database Schema
-- MySQL 8.0.16+
-- ERD Final: 8 Tabel
-- ============================================================

CREATE DATABASE IF NOT EXISTS stockly
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE stockly;

-- -----------------------------------------------------------
-- 1. PENGGUNA
--    Pemilik toko (Bu Siti, dsb.)
-- -----------------------------------------------------------
CREATE TABLE PENGGUNA (
  id_pengguna     INT             NOT NULL AUTO_INCREMENT,
  nama_pengguna   VARCHAR(100)    NOT NULL,
  email           VARCHAR(100)    NOT NULL,
  kata_sandi      VARCHAR(255)    NOT NULL,     -- bcrypt / argon2 hash
  nama_toko       VARCHAR(100)    NOT NULL,
  ambang_waspada  INT             NOT NULL DEFAULT 30,  -- hari sebelum kadaluarsa → Waspada
  ambang_mendesak INT             NOT NULL DEFAULT 7,   -- hari sebelum kadaluarsa → Mendesak
  CONSTRAINT pk_pengguna PRIMARY KEY (id_pengguna),
  CONSTRAINT uq_pengguna_email UNIQUE (email),
  CONSTRAINT chk_pengguna_ambang
    CHECK (ambang_mendesak >= 1
      AND ambang_waspada > ambang_mendesak)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------
-- 2. KATEGORI
--    Master kategori produk (shared/global)
-- -----------------------------------------------------------
CREATE TABLE KATEGORI (
  id_kategori     INT             NOT NULL AUTO_INCREMENT,
  nama_kategori   VARCHAR(50)     NOT NULL,
  CONSTRAINT pk_kategori PRIMARY KEY (id_kategori),
  CONSTRAINT uq_kategori_nama UNIQUE (nama_kategori)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------
-- 3. PRODUK
--    Produk milik pengguna; barcode EAN-13 (unik per pengguna)
-- -----------------------------------------------------------
CREATE TABLE PRODUK (
  id_produk       INT             NOT NULL AUTO_INCREMENT,
  id_pengguna     INT             NOT NULL,
  id_kategori     INT             NOT NULL,
  kode_barcode    VARCHAR(14)     NOT NULL,   -- EAN-13 (13 digit); VARCHAR(14) siap ITF-14
  nama_produk     VARCHAR(150)    NOT NULL,
  satuan          VARCHAR(20)     NOT NULL DEFAULT 'pcs',
  CONSTRAINT pk_produk PRIMARY KEY (id_produk),
  CONSTRAINT uq_produk_barcode_pengguna UNIQUE (id_pengguna, kode_barcode),
  CONSTRAINT fk_produk_pengguna
    FOREIGN KEY (id_pengguna) REFERENCES PENGGUNA (id_pengguna)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_produk_kategori
    FOREIGN KEY (id_kategori) REFERENCES KATEGORI (id_kategori)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_produk_barcode_len
    CHECK (CHAR_LENGTH(kode_barcode) BETWEEN 13 AND 14)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------
-- 4. SUPPLIER
--    Supplier milik pengguna; nama unik per pengguna
-- -----------------------------------------------------------
CREATE TABLE SUPPLIER (
  id_supplier     INT             NOT NULL AUTO_INCREMENT,
  id_pengguna     INT             NOT NULL,
  nama_supplier   VARCHAR(100)    NOT NULL,
  kontak          VARCHAR(50)     NULL,        -- nomor telp / email supplier
  CONSTRAINT pk_supplier PRIMARY KEY (id_supplier),
  CONSTRAINT uq_supplier_nama_pengguna UNIQUE (id_pengguna, nama_supplier),
  CONSTRAINT fk_supplier_pengguna
    FOREIGN KEY (id_pengguna) REFERENCES PENGGUNA (id_pengguna)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------
-- 5. BATCH_STOK
--    Satu kardus = satu batch; stok berkurang tiap tindakan
-- -----------------------------------------------------------
CREATE TABLE BATCH_STOK (
  id_batch            INT             NOT NULL AUTO_INCREMENT,
  id_produk           INT             NOT NULL,
  id_supplier         INT             NULL,     -- NULL jika supplier tidak diketahui / dihapus
  kode_batch          VARCHAR(20)     NOT NULL, -- format BCH-nnnn, dibuat sistem
  jumlah_stok         INT             NOT NULL,
  tgl_masuk           DATE            NOT NULL,
  tgl_kadaluarsa      DATE            NOT NULL,
  CONSTRAINT pk_batch_stok PRIMARY KEY (id_batch),
  CONSTRAINT uq_batch_kode UNIQUE (kode_batch),
  CONSTRAINT fk_batch_produk
    FOREIGN KEY (id_produk) REFERENCES PRODUK (id_produk)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_batch_supplier
    FOREIGN KEY (id_supplier) REFERENCES SUPPLIER (id_supplier)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_batch_jumlah
    CHECK (jumlah_stok >= 0),
  CONSTRAINT chk_batch_tanggal
    CHECK (tgl_kadaluarsa >= tgl_masuk)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------
-- 6. TINDAK_LANJUT
--    Riwayat tindakan (diskon / retur / dibuang) pada suatu batch
-- -----------------------------------------------------------
CREATE TABLE TINDAK_LANJUT (
  id_tindakan     INT             NOT NULL AUTO_INCREMENT,
  id_batch        INT             NOT NULL,
  jenis_tindakan  ENUM('diskon','retur','dibuang') NOT NULL,
  jumlah          INT             NOT NULL,     -- jumlah yang ditindak (1 s/d jumlah_stok saat itu)
  stok_sisa       INT             NOT NULL,     -- sisa stok batch tepat setelah tindakan
  waktu_tindakan  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  catatan         VARCHAR(255)    NULL,
  CONSTRAINT pk_tindak_lanjut PRIMARY KEY (id_tindakan),
  CONSTRAINT fk_tindak_batch
    FOREIGN KEY (id_batch) REFERENCES BATCH_STOK (id_batch)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_tindak_jumlah
    CHECK (jumlah >= 1),
  CONSTRAINT chk_tindak_sisa
    CHECK (stok_sisa >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------
-- 7. NOTIFIKASI
--    Satu notifikasi per batch per level (maks 3 per batch)
-- -----------------------------------------------------------
CREATE TABLE NOTIFIKASI (
  id_notifikasi       INT             NOT NULL AUTO_INCREMENT,
  id_batch            INT             NOT NULL,
  jenis_pengingat     ENUM('waspada','mendesak','kadaluarsa') NOT NULL,
  waktu_notifikasi    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status_baca         BOOLEAN         NOT NULL DEFAULT FALSE,
  CONSTRAINT pk_notifikasi PRIMARY KEY (id_notifikasi),
  CONSTRAINT uq_notifikasi_batch_level UNIQUE (id_batch, jenis_pengingat),
  CONSTRAINT fk_notifikasi_batch
    FOREIGN KEY (id_batch) REFERENCES BATCH_STOK (id_batch)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------
-- 8. TOKEN_RESET_SANDI
--    Token satu-kali untuk fitur "Lupa Kata Sandi"
-- -----------------------------------------------------------
CREATE TABLE TOKEN_RESET_SANDI (
  id_token            INT             NOT NULL AUTO_INCREMENT,
  id_pengguna         INT             NOT NULL,
  token_hash          VARCHAR(64)     NOT NULL,  -- SHA-256 hex; token asli tidak disimpan
  waktu_dibuat        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  waktu_kadaluarsa    DATETIME        NOT NULL,  -- waktu_dibuat + 30 menit
  status_terpakai     BOOLEAN         NOT NULL DEFAULT FALSE,
  CONSTRAINT pk_token PRIMARY KEY (id_token),
  CONSTRAINT uq_token_hash UNIQUE (token_hash),
  CONSTRAINT fk_token_pengguna
    FOREIGN KEY (id_pengguna) REFERENCES PENGGUNA (id_pengguna)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_token_waktu
    CHECK (waktu_kadaluarsa > waktu_dibuat)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Indeks tambahan (performa query umum)
-- ============================================================
CREATE INDEX idx_produk_pengguna     ON PRODUK (id_pengguna);
CREATE INDEX idx_batch_produk        ON BATCH_STOK (id_produk);
CREATE INDEX idx_batch_supplier      ON BATCH_STOK (id_supplier);
CREATE INDEX idx_batch_kadaluarsa    ON BATCH_STOK (tgl_kadaluarsa);
CREATE INDEX idx_tindak_batch        ON TINDAK_LANJUT (id_batch);
CREATE INDEX idx_notif_batch         ON NOTIFIKASI (id_batch);
CREATE INDEX idx_notif_status_baca   ON NOTIFIKASI (status_baca);
CREATE INDEX idx_token_pengguna      ON TOKEN_RESET_SANDI (id_pengguna);
CREATE INDEX idx_token_kadaluarsa    ON TOKEN_RESET_SANDI (waktu_kadaluarsa);
