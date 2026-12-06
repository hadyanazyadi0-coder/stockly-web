/**
 * Stockly - Database Seeder Script (Node.js / ESM)
 * Jalankan dengan: npm run db:seed
 */

import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log('🚀 Memulai proses seeding database Stockly...\n');

  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT) || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'stockly';

  // 1. Buat koneksi awal (tanpa memilih database untuk memastikan DB ada)
  console.log(`🔌 Menghubungkan ke MySQL di ${host}:${port}...`);
  let connection;
  try {
    connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
      multipleStatements: true,
    });
  } catch (err) {
    console.error('❌ Gagal terhubung ke MySQL Server:', err.message);
    console.error('Pastikan layanan MySQL aktif dan kredensial di file .env sudah sesuai.');
    process.exit(1);
  }

  try {
    // 2. Buat database jika belum ada
    console.log(`📦 Memastikan database \`${database}\` tersedia...`);
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.changeUser({ database });

    // 3. Jalankan schema.sql (Reset tabel jika ada)
    console.log('📄 Membersihkan dan mengeksekusi database/schema.sql...');
    await connection.query(`
      SET FOREIGN_KEY_CHECKS = 0;
      DROP TABLE IF EXISTS TOKEN_RESET_SANDI, NOTIFIKASI, TINDAK_LANJUT, BATCH_STOK, SUPPLIER, PRODUK, KATEGORI, PENGGUNA;
      SET FOREIGN_KEY_CHECKS = 1;
    `);
    const schemaPath = path.resolve(__dirname, '../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    await connection.query(schemaSql);
    console.log('✅ Ke-8 tabel berhasil dibuat / disiapkan sesuai ERD Final.');

    // 4. Siapkan Hash Password bcrypt untuk Bu Siti
    const saltRounds = 12;
    const passwordTeks = 'siti1234';
    const hashSandi = bcrypt.hashSync(passwordTeks, saltRounds);
    console.log(`🔐 Password Bu Siti ('${passwordTeks}') di-hash dengan bcrypt (cost ${saltRounds}):\n   ${hashSandi}`);

    // 5. Seeding KATEGORI
    console.log('\n🌱 Mengisi tabel KATEGORI...');
    const kategori = [
      'Minuman',
      'Makanan Ringan',
      'Mie & Pasta',
      'Bumbu & Rempah',
      'Minyak & Lemak',
      'Susu & Produk Olahan',
      'Kebersihan & Perawatan',
      'Sembako Pokok',
      'Frozen Food',
      'Lainnya',
    ];
    for (const kat of kategori) {
      await connection.query(
        'INSERT IGNORE INTO KATEGORI (nama_kategori) VALUES (?)',
        [kat]
      );
    }
    console.log(`✅ ${kategori.length} kategori master berhasil diisi.`);

    // 6. Seeding PENGGUNA (Akun contoh Bu Siti)
    console.log('🌱 Mengisi tabel PENGGUNA (Bu Siti)...');
    await connection.query(
      `INSERT INTO PENGGUNA 
         (id_pengguna, nama_pengguna, email, kata_sandi, nama_toko, ambang_waspada, ambang_mendesak)
       VALUES (1, 'Bu Siti', 'siti@tokomakmur.id', ?, 'Toko Makmur', 30, 7)
       ON DUPLICATE KEY UPDATE 
         nama_pengguna = VALUES(nama_pengguna),
         kata_sandi = VALUES(kata_sandi),
         nama_toko = VALUES(nama_toko),
         ambang_waspada = VALUES(ambang_waspada),
         ambang_mendesak = VALUES(ambang_mendesak);`,
      [hashSandi]
    );
    console.log('✅ Akun Bu Siti (siti@tokomakmur.id) siap digunakan.');

    // 7. Seeding SUPPLIER contoh
    console.log('🌱 Mengisi tabel SUPPLIER...');
    await connection.query(
      `INSERT INTO SUPPLIER (id_supplier, id_pengguna, nama_supplier, kontak)
       VALUES 
         (1, 1, 'PT Sumber Rejeki', '081234567890'),
         (2, 1, 'UD Maju Bersama',  'maju@gmail.com')
       ON DUPLICATE KEY UPDATE kontak = VALUES(kontak);`
    );
    console.log('✅ Supplier contoh berhasil diisi.');

    // 8. Seeding PRODUK (termasuk barcode uji 8991234567891)
    console.log('🌱 Mengisi tabel PRODUK (dengan barcode uji 8991234567891)...');
    await connection.query(
      `INSERT INTO PRODUK (id_produk, id_pengguna, id_kategori, kode_barcode, nama_produk, satuan)
       VALUES 
         (1, 1, 1, '8991234567891', 'Aqua 600ml',           'pcs'),
         (2, 1, 2, '8990000000013', 'Chitato Original 68g', 'pcs'),
         (3, 1, 8, '8990000000020', 'Beras Premium 5kg',    'karung')
       ON DUPLICATE KEY UPDATE nama_produk = VALUES(nama_produk);`
    );
    console.log('✅ Barcode uji 8991234567891 (Aqua 600ml) berhasil didaftarkan.');

    // 9. Seeding BATCH_STOK
    console.log('🌱 Mengisi tabel BATCH_STOK...');
    await connection.query(
      `INSERT INTO BATCH_STOK (id_batch, id_produk, id_supplier, kode_batch, jumlah_stok, tgl_masuk, tgl_kadaluarsa)
       VALUES 
         (1, 1, 1, 'BCH-0001', 18, CURDATE() - INTERVAL 20 DAY, CURDATE() + INTERVAL 5 DAY),
         (2, 1, 1, 'BCH-0002', 48, CURDATE() - INTERVAL 10 DAY, CURDATE() + INTERVAL 20 DAY),
         (3, 1, 2, 'BCH-0003', 48, CURDATE(),                   CURDATE() + INTERVAL 60 DAY),
         (4, 2, 1, 'BCH-0004', 25, CURDATE() - INTERVAL 5 DAY,  CURDATE() + INTERVAL 3 DAY),
         (5, 3, 2, 'BCH-0005', 10, CURDATE(),                   CURDATE() + INTERVAL 90 DAY)
       ON DUPLICATE KEY UPDATE jumlah_stok = VALUES(jumlah_stok);`
    );
    console.log('✅ Batch stok contoh berhasil diisi (bervariasi: Mendesak, Waspada, Aman).');

    // 10. Seeding TINDAK_LANJUT
    console.log('🌱 Mengisi tabel TINDAK_LANJUT...');
    await connection.query(
      `INSERT INTO TINDAK_LANJUT (id_tindakan, id_batch, jenis_tindakan, jumlah, stok_sisa, waktu_tindakan, catatan)
       VALUES 
         (1, 1, 'diskon',  6, 18, NOW() - INTERVAL 2 DAY, 'Diskon 20% mendekati kedaluwarsa'),
         (2, 4, 'dibuang', 5, 25, NOW() - INTERVAL 1 DAY, 'Kemasan rusak saat pengiriman')
       ON DUPLICATE KEY UPDATE catatan = VALUES(catatan);`
    );
    console.log('✅ Riwayat tindak lanjut contoh berhasil diisi.');

    // 11. Seeding NOTIFIKASI
    console.log('🌱 Mengisi tabel NOTIFIKASI...');
    await connection.query(
      `INSERT INTO NOTIFIKASI (id_notifikasi, id_batch, jenis_pengingat, waktu_notifikasi, status_baca)
       VALUES 
         (1, 1, 'mendesak', NOW() - INTERVAL 1 DAY, FALSE),
         (2, 2, 'waspada',  NOW(),                  FALSE)
       ON DUPLICATE KEY UPDATE status_baca = VALUES(status_baca);`
    );
    console.log('✅ Notifikasi contoh berhasil diisi.');

    console.log('\n🎉 PROSES SEEDING SELESAI DENGAN SUKSES!');
    console.log('--------------------------------------------------');
    console.log('Kredensial Akun Contoh Bu Siti:');
    console.log('  Email       : siti@tokomakmur.id');
    console.log('  Password    : siti1234');
    console.log('  Toko        : Toko Makmur');
    console.log('  Ambang      : Waspada H-30, Mendesak H-7');
    console.log('  Barcode Uji : 8991234567891 (EAN-13, Aqua 600ml)');
    console.log('--------------------------------------------------\n');
  } finally {
    if (connection) await connection.end();
  }
}

main().catch((err) => {
  console.error('\n❌ Terjadi kesalahan saat seeding:', err);
  process.exit(1);
});
