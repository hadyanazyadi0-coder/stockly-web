/**
 * Stockly - Helper Kalkulasi Status Batch
 * Sesuai Spesifikasi Database Bagian 2 (Fitur 7, 8, 21) & Bagian 4
 *
 * Status batch dihitung dinamis (TIDAK disimpan di kolom tabel):
 * - kadaluarsa : sisa_hari < 0 (atau <= 0 hari saat jatuh tempo habis)
 * - mendesak   : 0 <= sisa_hari <= ambang_mendesak (bawaan: 7 hari)
 * - waspada    : ambang_mendesak < sisa_hari <= ambang_waspada (bawaan: 30 hari)
 * - aman       : sisa_hari > ambang_waspada
 * - habis      : jumlah_stok <= 0
 */

export type StatusBatch = 'kadaluarsa' | 'mendesak' | 'waspada' | 'aman' | 'habis';

export type TingkatUrgensi = 1 | 2 | 3 | 4 | 5; // 1 paling mendesak (kadaluarsa), 5 habis/non-aktif

export interface InfoStatusBatch {
  status: StatusBatch;
  sisaHari: number;
  label: string;
  tingkatUrgensi: TingkatUrgensi;
  warnaBadge: {
    bg: string;
    text: string;
    border: string;
  };
  deskripsiWaktu: string;
  perluPerhatian: boolean;
  membutuhkanNotifikasi: boolean;
  jenisPengingat: 'kadaluarsa' | 'mendesak' | 'waspada' | null;
}

export interface ParameterKalkulasi {
  tglKadaluarsa: string | Date;
  jumlahStok: number;
  ambangWaspada?: number;  // bawaan: 30
  ambangMendesak?: number; // bawaan: 7
  tanggalReferensi?: string | Date; // bawaan: hari ini
}

/**
 * Normalisasi objek Date / string ke format Date tanpa komponen jam (00:00:00 UTC/lokal)
 */
export function normalisasiTanggal(val: string | Date): Date {
  const d = typeof val === 'string' ? new Date(val) : new Date(val.getTime());
  // Set jam, menit, detik, ms ke 0
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Hitung selisih hari antara tglKadaluarsa dan tanggal referensi (tglKadaluarsa - referensi)
 */
export function hitungSisaHari(tglKadaluarsa: string | Date, tglReferensi: string | Date = new Date()): number {
  const target = normalisasiTanggal(tglKadaluarsa);
  const ref = normalisasiTanggal(tglReferensi);
  const diffMs = target.getTime() - ref.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Menghasilkan teks deskripsi waktu dalam bahasa Indonesia yang ramah pengguna
 */
export function formatDeskripsiWaktu(sisaHari: number): string {
  if (sisaHari < -1) return `Lewat ${Math.abs(sisaHari)} hari yang lalu`;
  if (sisaHari === -1) return 'Lewat kemarin';
  if (sisaHari === 0) return 'Kedaluwarsa hari ini';
  if (sisaHari === 1) return 'Besok (1 hari lagi)';
  return `${sisaHari} hari lagi`;
}

/**
 * Fungsi Utama: Kalkulasi Status Batch
 */
export function kalkulasiStatusBatch(params: ParameterKalkulasi): InfoStatusBatch {
  const {
    tglKadaluarsa,
    jumlahStok,
    ambangWaspada = 30,
    ambangMendesak = 7,
    tanggalReferensi = new Date(),
  } = params;

  // 1. Batch habis (stok = 0)
  if (jumlahStok <= 0) {
    const sisa = hitungSisaHari(tglKadaluarsa, tanggalReferensi);
    return {
      status: 'habis',
      sisaHari: sisa,
      label: 'Stok Habis',
      tingkatUrgensi: 5,
      warnaBadge: {
        bg: 'bg-gray-100',
        text: 'text-gray-600',
        border: 'border-gray-200',
      },
      deskripsiWaktu: formatDeskripsiWaktu(sisa),
      perluPerhatian: false,
      membutuhkanNotifikasi: false,
      jenisPengingat: null,
    };
  }

  const sisaHari = hitungSisaHari(tglKadaluarsa, tanggalReferensi);

  // 2. Kadaluarsa (sisa hari < 0)
  if (sisaHari < 0) {
    return {
      status: 'kadaluarsa',
      sisaHari,
      label: 'Kedaluwarsa',
      tingkatUrgensi: 1,
      warnaBadge: {
        bg: 'bg-red-100',
        text: 'text-red-700',
        border: 'border-red-300',
      },
      deskripsiWaktu: formatDeskripsiWaktu(sisaHari),
      perluPerhatian: true,
      membutuhkanNotifikasi: true,
      jenisPengingat: 'kadaluarsa',
    };
  }

  // 3. Mendesak (0 <= sisa hari <= ambang_mendesak)
  if (sisaHari <= ambangMendesak) {
    return {
      status: 'mendesak',
      sisaHari,
      label: sisaHari === 0 ? 'Hari Ini' : `H-${sisaHari} (Mendesak)`,
      tingkatUrgensi: 2,
      warnaBadge: {
        bg: 'bg-orange-100',
        text: 'text-orange-700',
        border: 'border-orange-300',
      },
      deskripsiWaktu: formatDeskripsiWaktu(sisaHari),
      perluPerhatian: true,
      membutuhkanNotifikasi: true,
      jenisPengingat: 'mendesak',
    };
  }

  // 4. Waspada (ambang_mendesak < sisa hari <= ambang_waspada)
  if (sisaHari <= ambangWaspada) {
    return {
      status: 'waspada',
      sisaHari,
      label: `H-${sisaHari} (Waspada)`,
      tingkatUrgensi: 3,
      warnaBadge: {
        bg: 'bg-yellow-100',
        text: 'text-yellow-800',
        border: 'border-yellow-300',
      },
      deskripsiWaktu: formatDeskripsiWaktu(sisaHari),
      perluPerhatian: true,
      membutuhkanNotifikasi: true,
      jenisPengingat: 'waspada',
    };
  }

  // 5. Aman (sisa hari > ambang_waspada)
  return {
    status: 'aman',
    sisaHari,
    label: 'Aman',
    tingkatUrgensi: 4,
    warnaBadge: {
      bg: 'bg-emerald-100',
      text: 'text-emerald-700',
      border: 'border-emerald-300',
    },
    deskripsiWaktu: formatDeskripsiWaktu(sisaHari),
    perluPerhatian: false,
    membutuhkanNotifikasi: false,
    jenisPengingat: null,
  };
}
