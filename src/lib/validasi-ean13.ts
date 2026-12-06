/**
 * Stockly - Validasi EAN-13 & Barcode Produk
 * Sesuai Spesifikasi Database Bagian 1, 2, dan 4
 *
 * Algoritma EAN-13 (13 digit):
 * - 12 digit data + 1 digit check digit di posisi ke-13.
 * - Pembobotan dari kiri (1-based):
 *   Posisi ganjil (1, 3, 5, 7, 9, 11) dikali 1
 *   Posisi genap  (2, 4, 6, 8, 10, 12) dikali 3
 * - Check digit = (10 - (total_bobot % 10)) % 10
 */

/**
 * Hitung check digit EAN-13 dari 12 digit pertama.
 * @param digits12 String atau array 12 digit angka
 * @returns check digit (0–9)
 */
export function hitungCheckDigitEAN13(digits12: string | number[]): number {
  const arr =
    typeof digits12 === 'string'
      ? digits12.split('').map(Number)
      : digits12;

  if (arr.length !== 12 || arr.some(isNaN)) {
    throw new Error('Input harus tepat 12 digit angka untuk menghitung check digit EAN-13.');
  }

  // Posisi 0-based: index 0 (posisi 1) × 1, index 1 (posisi 2) × 3, dst.
  const sum = arr.reduce((acc, digit, idx) => {
    const multiplier = idx % 2 === 0 ? 1 : 3;
    return acc + digit * multiplier;
  }, 0);

  return (10 - (sum % 10)) % 10;
}

/**
 * Validasi apakah string adalah EAN-13 yang valid.
 * - Panjang tepat 13 karakter angka
 * - Check digit di digit ke-13 sesuai perhitungan
 *
 * @param barcode String barcode
 * @returns boolean true jika barcode valid
 */
export function validasiEAN13(barcode: string): boolean {
  if (!/^\d{13}$/.test(barcode)) return false;

  const digits = barcode.split('').map(Number);
  const checkDigitAktual = digits[12];
  const checkDigitDiharapkan = hitungCheckDigitEAN13(digits.slice(0, 12));

  return checkDigitAktual === checkDigitDiharapkan;
}

/**
 * Validasi barcode yang menampung format EAN-13 (13 digit) atau ITF-14 (14 digit).
 * Sesuai kolom database: VARCHAR(14).
 *
 * @param barcode String barcode
 */
export function validasiBarcode(barcode: string): {
  valid: boolean;
  format: 'EAN-13' | 'ITF-14' | 'tidak_dikenal';
  pesan: string;
} {
  const trimmed = barcode.trim();

  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      format: 'tidak_dikenal',
      pesan: 'Barcode hanya boleh berisi digit angka 0-9.',
    };
  }

  if (trimmed.length === 13) {
    const isValid = validasiEAN13(trimmed);
    return {
      valid: isValid,
      format: 'EAN-13',
      pesan: isValid
        ? 'Barcode EAN-13 valid.'
        : 'Digit cek (check digit) EAN-13 tidak valid.',
    };
  }

  if (trimmed.length === 14) {
    // ITF-14: 13 digit data + 1 digit check digit.
    // Pembobotan dari kiri (1-based index 1..13):
    // Posisi ganjil dikali 3, posisi genap dikali 1.
    const digits = trimmed.split('').map(Number);
    const sum = digits.slice(0, 13).reduce((acc, digit, idx) => {
      const multiplier = idx % 2 === 0 ? 3 : 1;
      return acc + digit * multiplier;
    }, 0);
    const expected = (10 - (sum % 10)) % 10;
    const isValid = digits[13] === expected;

    return {
      valid: isValid,
      format: 'ITF-14',
      pesan: isValid
        ? 'Barcode ITF-14 valid.'
        : 'Digit cek (check digit) ITF-14 tidak valid.',
    };
  }

  return {
    valid: false,
    format: 'tidak_dikenal',
    pesan: `Panjang barcode (${trimmed.length} digit) tidak valid. Harus 13 digit (EAN-13) atau 14 digit (ITF-14).`,
  };
}
