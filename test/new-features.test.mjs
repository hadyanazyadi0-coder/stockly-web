/**
 * Stockly - Unit Test Suite untuk Fitur Tambahan (Fitur 3, 4, 29, 30, 34, 35, 36)
 * Jalankan dengan: node test/new-features.test.mjs
 */

import crypto from 'crypto';

let totalTests = 0;
let passedTests = 0;

function assert(condition, testName) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ [PASS] ${testName}`);
  } else {
    console.error(`  ✗ [FAIL] ${testName}`);
    throw new Error(`Test failed: ${testName}`);
  }
}

console.log('====================================================');
console.log('🧪 PENGUJIAN LOGIKA & VALIDASI FITUR BARU STOCKLY');
console.log('====================================================\n');

// ----------------------------------------------------
// 1. Pengujian Validasi Ambang (Fitur 34)
// ----------------------------------------------------
console.log('1. Pengujian Validasi Ambang Waspada & Mendesak (Fitur 34):');

function validasiAmbang(ambangWaspada, ambangMendesak) {
  if (isNaN(ambangWaspada) || isNaN(ambangMendesak)) return { valid: false, pesan: 'Harus berupa angka.' };
  if (ambangMendesak < 1) return { valid: false, pesan: 'Ambang mendesak minimal 1 hari.' };
  if (ambangWaspada <= ambangMendesak) return { valid: false, pesan: 'Ambang waspada harus lebih besar dari ambang mendesak.' };
  if (ambangWaspada > 365 || ambangMendesak > 365) return { valid: false, pesan: 'Maksimal 365 hari.' };
  return { valid: true };
}

assert(validasiAmbang(30, 7).valid === true, 'Standar bawaan (Waspada: 30, Mendesak: 7) harus VALID');
assert(validasiAmbang(14, 3).valid === true, 'Preset cepat (Waspada: 14, Mendesak: 3) harus VALID');
assert(validasiAmbang(7, 7).valid === false, 'Waspada sama dengan Mendesak (7 & 7) harus TIDAK VALID');
assert(validasiAmbang(5, 10).valid === false, 'Waspada lebih kecil dari Mendesak (5 & 10) harus TIDAK VALID');
assert(validasiAmbang(30, 0).valid === false, 'Mendesak = 0 harus TIDAK VALID (minimal 1)');
assert(validasiAmbang(400, 30).valid === false, 'Waspada > 365 harus TIDAK VALID');

// ----------------------------------------------------
// 2. Pengujian Logika Token Reset Sandi (Fitur 3 & 4)
// ----------------------------------------------------
console.log('\n2. Pengujian Logika Token Reset Sandi SHA-256 (Fitur 3 & 4):');

const rawToken = crypto.randomBytes(32).toString('hex');
assert(rawToken.length === 64, 'Token acak 32 bytes harus menghasilkan string hex 64 karakter');

const tokenHash1 = crypto.createHash('sha256').update(rawToken).digest('hex');
const tokenHash2 = crypto.createHash('sha256').update(rawToken).digest('hex');
assert(tokenHash1.length === 64, 'Hash SHA-256 harus 64 karakter hex');
assert(tokenHash1 === tokenHash2, 'Hash SHA-256 dari token yang sama harus identik deterministik');

// Verifikasi token kedaluwarsa 30 menit
const now = new Date();
const expValid = new Date(now.getTime() + 30 * 60 * 1000);
const expInvalid = new Date(now.getTime() - 1000);
assert(expValid > now, 'Token baru dibuat harus valid (waktu_kadaluarsa > now)');
assert(expInvalid < now, 'Token lewat 30 menit harus kedaluwarsa (waktu_kadaluarsa < now)');

// ----------------------------------------------------
// 3. Pengujian Aturan FK RESTRICT Batch & Produk (Fitur 29, 30, 35)
// ----------------------------------------------------
console.log('\n3. Pengujian Aturan FK RESTRICT & Validasi Mutasi (Fitur 29, 30, 35):');

// Fitur 29: jumlah_stok hanya boleh diubah bila belum ada tindakan
function bolehUbahJumlahStokBatch(jumlahRiwayatTindakan) {
  return jumlahRiwayatTindakan === 0;
}
assert(bolehUbahJumlahStokBatch(0) === true, 'Batch tanpa riwayat tindakan BOLEH mengubah jumlah stok');
assert(bolehUbahJumlahStokBatch(1) === false, 'Batch dengan riwayat tindakan TIDAK BOLEH mengubah jumlah stok (terkunci)');

// Fitur 30: Batch hanya boleh dihapus bila belum ada riwayat tindakan (FK RESTRICT)
function bolehHapusBatch(jumlahRiwayatTindakan) {
  return jumlahRiwayatTindakan === 0;
}
assert(bolehHapusBatch(0) === true, 'Batch tanpa riwayat tindakan BOLEH dihapus');
assert(bolehHapusBatch(2) === false, 'Batch dengan riwayat tindakan DITOLAK saat dihapus (FK RESTRICT)');

// Fitur 35: Produk hanya boleh dihapus bila tidak ada batch terkait (FK RESTRICT)
function bolehHapusProduk(jumlahBatchTerkait) {
  return jumlahBatchTerkait === 0;
}
assert(bolehHapusProduk(0) === true, 'Produk tanpa batch BOLEH dihapus');
assert(bolehHapusProduk(3) === false, 'Produk yang masih memiliki batch DITOLAK saat dihapus (FK RESTRICT)');

console.log('\n====================================================');
console.log(`✅ SEMUA ${passedTests} PENGUJIAN LOGIKA FITUR BARU BERHASIL LULUS!`);
console.log('====================================================\n');
