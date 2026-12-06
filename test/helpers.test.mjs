/**
 * Stockly - Unit Test Suite untuk Helper Bisnis & Validasi
 * Jalankan dengan: node test/helpers.test.mjs
 */

import { validasiEAN13, hitungCheckDigitEAN13, validasiBarcode } from '../src/lib/validasi-ean13.ts';
import { kalkulasiStatusBatch, hitungSisaHari, formatDeskripsiWaktu } from '../src/lib/kalkulasi-status.ts';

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
console.log('🧪 PENGUJIAN HELPER BISNIS STOCKLY');
console.log('====================================================\n');

// ----------------------------------------------------
// 1. Pengujian Validasi EAN-13 & Check Digit
// ----------------------------------------------------
console.log('1. Pengujian Validasi EAN-13 & Barcode Uji:');

// Barcode uji dokumen: 8991234567891
assert(hitungCheckDigitEAN13('899123456789') === 1, 'Check digit 899123456789 harus menghasilkan 1');
assert(validasiEAN13('8991234567891') === true, 'Barcode uji 8991234567891 harus VALID EAN-13');

// Barcode valid lainnya
assert(validasiEAN13('8990000000013') === true, 'Barcode Chitato 8990000000013 harus valid');
assert(validasiEAN13('8990000000020') === true, 'Barcode Beras 8990000000020 harus valid');

// Barcode salah check digit
assert(validasiEAN13('8991234567890') === false, 'Barcode dengan check digit salah (8991234567890) harus TIDAK VALID');
assert(validasiEAN13('8991234567892') === false, 'Barcode dengan check digit salah (8991234567892) harus TIDAK VALID');

// Barcode salah format
assert(validasiEAN13('89912345678') === false, 'Barcode kurang dari 13 digit harus TIDAK VALID');
assert(validasiEAN13('89912345678911') === false, 'Barcode lebih dari 13 digit harus TIDAK VALID untuk EAN-13');
assert(validasiEAN13('899123456789A') === false, 'Barcode yang memuat huruf harus TIDAK VALID');

// Helper wrapper validasiBarcode
const res1 = validasiBarcode('8991234567891');
assert(res1.valid === true && res1.format === 'EAN-13', 'validasiBarcode 8991234567891 mengenali format EAN-13 valid');

const res2 = validasiBarcode('18991234567898');
assert(res2.format === 'ITF-14', 'validasiBarcode mengenali format ITF-14 14 digit');

// ----------------------------------------------------
// 2. Pengujian Kalkulasi Status Batch Dinamis
// ----------------------------------------------------
console.log('\n2. Pengujian Kalkulasi Status Batch (Fitur 7, 8, 21):');

const hariIni = new Date();

// Kasus A: Kadaluarsa (H-5 yang lalu)
const tglKadaluarsa = new Date(hariIni);
tglKadaluarsa.setDate(tglKadaluarsa.getDate() - 5);
const resKadaluarsa = kalkulasiStatusBatch({
  tglKadaluarsa,
  jumlahStok: 10,
  ambangWaspada: 30,
  ambangMendesak: 7,
  tanggalReferensi: hariIni,
});
assert(resKadaluarsa.status === 'kadaluarsa', 'Status harus "kadaluarsa" saat sisa hari < 0');
assert(resKadaluarsa.tingkatUrgensi === 1, 'Tingkat urgensi kadaluarsa harus 1');
assert(resKadaluarsa.membutuhkanNotifikasi === true, 'Kadaluarsa harus membutuhkan notifikasi');
assert(resKadaluarsa.jenisPengingat === 'kadaluarsa', 'Jenis pengingat harus "kadaluarsa"');

// Kasus B: Mendesak (3 hari lagi)
const tglMendesak = new Date(hariIni);
tglMendesak.setDate(tglMendesak.getDate() + 3);
const resMendesak = kalkulasiStatusBatch({
  tglKadaluarsa: tglMendesak,
  jumlahStok: 24,
  ambangWaspada: 30,
  ambangMendesak: 7,
  tanggalReferensi: hariIni,
});
assert(resMendesak.status === 'mendesak', 'Status harus "mendesak" saat sisa hari <= 7');
assert(resMendesak.tingkatUrgensi === 2, 'Tingkat urgensi mendesak harus 2');
assert(resMendesak.membutuhkanNotifikasi === true, 'Mendesak harus membutuhkan notifikasi');
assert(resMendesak.jenisPengingat === 'mendesak', 'Jenis pengingat harus "mendesak"');

// Kasus C: Waspada (20 hari lagi)
const tglWaspada = new Date(hariIni);
tglWaspada.setDate(tglWaspada.getDate() + 20);
const resWaspada = kalkulasiStatusBatch({
  tglKadaluarsa: tglWaspada,
  jumlahStok: 48,
  ambangWaspada: 30,
  ambangMendesak: 7,
  tanggalReferensi: hariIni,
});
assert(resWaspada.status === 'waspada', 'Status harus "waspada" saat 7 < sisa hari <= 30');
assert(resWaspada.tingkatUrgensi === 3, 'Tingkat urgensi waspada harus 3');
assert(resWaspada.membutuhkanNotifikasi === true, 'Waspada harus membutuhkan notifikasi');
assert(resWaspada.jenisPengingat === 'waspada', 'Jenis pengingat harus "waspada"');

// Kasus D: Aman (60 hari lagi)
const tglAman = new Date(hariIni);
tglAman.setDate(tglAman.getDate() + 60);
const resAman = kalkulasiStatusBatch({
  tglKadaluarsa: tglAman,
  jumlahStok: 48,
  ambangWaspada: 30,
  ambangMendesak: 7,
  tanggalReferensi: hariIni,
});
assert(resAman.status === 'aman', 'Status harus "aman" saat sisa hari > 30');
assert(resAman.tingkatUrgensi === 4, 'Tingkat urgensi aman harus 4');
assert(resAman.membutuhkanNotifikasi === false, 'Aman TIDAK membutuhkan notifikasi');
assert(resAman.jenisPengingat === null, 'Jenis pengingat aman harus null');

// Kasus E: Stok Habis (stok = 0)
const resHabis = kalkulasiStatusBatch({
  tglKadaluarsa: tglMendesak,
  jumlahStok: 0,
  ambangWaspada: 30,
  ambangMendesak: 7,
  tanggalReferensi: hariIni,
});
assert(resHabis.status === 'habis', 'Status harus "habis" saat stok = 0');
assert(resHabis.membutuhkanNotifikasi === false, 'Stok habis tidak boleh memicu notifikasi');

// ----------------------------------------------------
// 3. Pengujian Logika Fitur 21 (Notifikasi Otomatis)
// ----------------------------------------------------
console.log('\n3. Pengujian Simulasi Aturan Fitur 21.6:');

// Aturan 3: Level tertinggi saja
// Batch baru dicatat dengan sisa 5 hari -> hanya dapat notifikasi 'mendesak'
const infoBaru = kalkulasiStatusBatch({
  tglKadaluarsa: tglMendesak, // H+3
  jumlahStok: 10,
  ambangWaspada: 30,
  ambangMendesak: 7,
  tanggalReferensi: hariIni,
});
assert(
  infoBaru.jenisPengingat === 'mendesak',
  'Batch H-3 hanya menghasilkan 1 jenis pengingat "mendesak" (bukan waspada & mendesak sekaligus)'
);

// Aturan 4: Batch dengan jumlah_stok = 0 tidak diperiksa / memicu pengingat
const infoHabis = kalkulasiStatusBatch({
  tglKadaluarsa: tglKadaluarsa, // sudah lewat
  jumlahStok: 0,
  ambangWaspada: 30,
  ambangMendesak: 7,
  tanggalReferensi: hariIni,
});
assert(
  infoHabis.membutuhkanNotifikasi === false,
  'Batch dengan stok 0 tidak memicu notifikasi meskipun sudah lewat tanggal'
);

console.log('\n====================================================');
console.log(`✅ SEMUA ${passedTests} PENGUJIAN BERHASIL LULUS 100%!`);
console.log('====================================================\n');
