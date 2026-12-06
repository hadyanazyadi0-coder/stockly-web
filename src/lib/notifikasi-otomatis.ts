/**
 * Stockly - Fitur 21: Pembuatan Notifikasi Pengingat Otomatis
 * Sesuai Dokumen Spesifikasi Fitur 21 & Bagian 4 Kamus Data
 *
 * Alur Proses:
 * 1. Dipicu saat pengguna masuk (login), membuka Beranda / Pengingat, atau menyimpan batch baru.
 * 2. Membaca ambang_waspada dan ambang_mendesak dari PENGGUNA.
 * 3. Membaca seluruh batch aktif (jumlah_stok > 0) milik pengguna melalui BATCH_STOK -> PRODUK.
 * 4. Menentukan level pengingat aktif setiap batch ('kadaluarsa' | 'mendesak' | 'waspada').
 *    - Batch dengan level 'aman' atau jumlah_stok = 0 dilewati.
 *    - Aturan Level Tertinggi Saja: hanya level yang sedang berlaku yang dibuat (Fitur 21.6 Aturan 3).
 * 5. Memeriksa apakah notifikasi untuk (id_batch, jenis_pengingat) sudah ada.
 * 6. Jika belum ada, menyisipkan baris baru ke tabel NOTIFIKASI dengan status_baca = false.
 * 7. Pembatasan frekuensi: paling sering sekali per 5 menit per sesi/toko (Fitur 21.6 Aturan 7).
 */

import { query, execute } from './db';
import { kalkulasiStatusBatch } from './kalkulasi-status';

export interface HasilPembuatanNotifikasi {
  idPengguna: number;
  totalBatchAktifDiperiksa: number;
  notifikasiBaruDibuat: number;
  notifikasiSudahAda: number;
  dilewati: number;
  timestamp: string;
  detail: Array<{
    idBatch: number;
    kodeBatch: string;
    namaProduk: string;
    jenisPengingat: 'kadaluarsa' | 'mendesak' | 'waspada';
    status: 'dibuat' | 'sudah_ada' | 'error';
    pesan?: string;
  }>;
}

// Cache throttling waktu eksekusi terakhir per id_pengguna
const cacheTerakhirDiperiksa = new Map<number, number>();
const JEDA_MINIMAL_MS = 5 * 60 * 1000; // 5 menit

/**
 * Menjalankan proses pemeriksaan dan pembuatan notifikasi otomatis (Fitur 21)
 *
 * @param idPengguna ID Pengguna (pemilik toko)
 * @param opsi Opsi tambahan seperti bypass throttle (force)
 */
export async function buatNotifikasiOtomatis(
  idPengguna: number,
  opsi: { force?: boolean } = {}
): Promise<HasilPembuatanNotifikasi> {
  const sekarang = Date.now();
  const terakhir = cacheTerakhirDiperiksa.get(idPengguna);

  // Periksa jeda 5 menit (kecuali dipaksa dengan force: true)
  if (!opsi.force && terakhir && sekarang - terakhir < JEDA_MINIMAL_MS) {
    return {
      idPengguna,
      totalBatchAktifDiperiksa: 0,
      notifikasiBaruDibuat: 0,
      notifikasiSudahAda: 0,
      dilewati: 0,
      timestamp: new Date().toISOString(),
      detail: [],
    };
  }

  // 1. Ambil data ambang pengguna
  const penggunaRows = await query<Array<{ ambang_waspada: number; ambang_mendesak: number }>>(
    'SELECT ambang_waspada, ambang_mendesak FROM PENGGUNA WHERE id_pengguna = ?',
    [idPengguna]
  );

  if (!penggunaRows || penggunaRows.length === 0) {
    throw new Error(`Pengguna dengan ID ${idPengguna} tidak ditemukan.`);
  }

  const ambangWaspada = penggunaRows[0].ambang_waspada ?? 30;
  const ambangMendesak = penggunaRows[0].ambang_mendesak ?? 7;

  // 2. Ambil seluruh batch aktif milik pengguna (jumlah_stok > 0)
  interface BatchRow {
    id_batch: number;
    kode_batch: string;
    nama_produk: string;
    jumlah_stok: number;
    tgl_kadaluarsa: string;
  }

  const batches = await query<BatchRow[]>(
    `SELECT 
       b.id_batch,
       b.kode_batch,
       p.nama_produk,
       b.jumlah_stok,
       b.tgl_kadaluarsa
     FROM BATCH_STOK b
     INNER JOIN PRODUK p ON b.id_produk = p.id_produk
     WHERE p.id_pengguna = ? AND b.jumlah_stok > 0`,
    [idPengguna]
  );

  let notifikasiBaruDibuat = 0;
  let notifikasiSudahAda = 0;
  let dilewati = 0;
  const detail: HasilPembuatanNotifikasi['detail'] = [];

  const hariIni = new Date();

  // 3. Evaluasi setiap batch aktif
  for (const b of batches) {
    const info = kalkulasiStatusBatch({
      tglKadaluarsa: b.tgl_kadaluarsa,
      jumlahStok: b.jumlah_stok,
      ambangWaspada,
      ambangMendesak,
      tanggalReferensi: hariIni,
    });

    // Jika aman atau habis, tidak perlu notifikasi
    if (!info.membutuhkanNotifikasi || !info.jenisPengingat) {
      dilewati++;
      continue;
    }

    const jenisPengingat = info.jenisPengingat;

    // 4. Periksa apakah notifikasi untuk (id_batch, jenis_pengingat) sudah ada
    const existing = await query<Array<{ id_notifikasi: number }>>(
      'SELECT id_notifikasi FROM NOTIFIKASI WHERE id_batch = ? AND jenis_pengingat = ? LIMIT 1',
      [b.id_batch, jenisPengingat]
    );

    if (existing && existing.length > 0) {
      notifikasiSudahAda++;
      detail.push({
        idBatch: b.id_batch,
        kodeBatch: b.kode_batch,
        namaProduk: b.nama_produk,
        jenisPengingat,
        status: 'sudah_ada',
      });
      continue;
    }

    // 5. Buat notifikasi baru
    try {
      await execute(
        `INSERT INTO NOTIFIKASI (id_batch, jenis_pengingat, waktu_notifikasi, status_baca)
         VALUES (?, ?, NOW(), FALSE)`,
        [b.id_batch, jenisPengingat]
      );

      notifikasiBaruDibuat++;
      detail.push({
        idBatch: b.id_batch,
        kodeBatch: b.kode_batch,
        namaProduk: b.nama_produk,
        jenisPengingat,
        status: 'dibuat',
      });
    } catch (err: any) {
      // Tangani duplicate entry secara elegan (jika terjadi race condition)
      if (err.code === 'ER_DUP_ENTRY') {
        notifikasiSudahAda++;
        detail.push({
          idBatch: b.id_batch,
          kodeBatch: b.kode_batch,
          namaProduk: b.nama_produk,
          jenisPengingat,
          status: 'sudah_ada',
        });
      } else {
        detail.push({
          idBatch: b.id_batch,
          kodeBatch: b.kode_batch,
          namaProduk: b.nama_produk,
          jenisPengingat,
          status: 'error',
          pesan: err.message,
        });
      }
    }
  }

  // Update timestamp cache
  cacheTerakhirDiperiksa.set(idPengguna, Date.now());

  return {
    idPengguna,
    totalBatchAktifDiperiksa: batches.length,
    notifikasiBaruDibuat,
    notifikasiSudahAda,
    dilewati,
    timestamp: new Date().toISOString(),
    detail,
  };
}

/**
 * Helper untuk menghitung jumlah notifikasi yang belum dibaca (Fitur 6 - lencana navigasi)
 */
export async function hitungNotifikasiBelumDibaca(idPengguna: number): Promise<number> {
  const rows = await query<Array<{ total: number }>>(
    `SELECT COUNT(n.id_notifikasi) AS total
     FROM NOTIFIKASI n
     INNER JOIN BATCH_STOK b ON n.id_batch = b.id_batch
     INNER JOIN PRODUK p ON b.id_produk = p.id_produk
     WHERE p.id_pengguna = ? AND n.status_baca = FALSE`,
    [idPengguna]
  );
  return rows?.[0]?.total ?? 0;
}
