import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { withTransaction, query } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const batchId = Number(id);

    if (!batchId) {
      return NextResponse.json({ success: false, pesan: 'ID batch tidak valid.' }, { status: 400 });
    }

    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { jenis_tindakan, jumlah, catatan } = await req.json();

    if (!['diskon', 'retur', 'dibuang'].includes(jenis_tindakan)) {
      return NextResponse.json(
        { success: false, pesan: "Jenis tindakan harus 'diskon', 'retur', atau 'dibuang'." },
        { status: 400 }
      );
    }

    const jumlahTindak = Number(jumlah);
    if (!jumlahTindak || jumlahTindak < 1) {
      return NextResponse.json(
        { success: false, pesan: 'Jumlah yang ditindak minimal 1.' },
        { status: 400 }
      );
    }

    // Pastikan kepemilikan batch oleh pengguna
    const checkOwnership = await query<any[]>(
      `SELECT b.id_batch, b.kode_batch, p.nama_produk 
       FROM BATCH_STOK b
       INNER JOIN PRODUK p ON b.id_produk = p.id_produk
       WHERE b.id_batch = ? AND p.id_pengguna = ?`,
      [batchId, idPengguna]
    );

    if (!checkOwnership || checkOwnership.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Batch tidak ditemukan atau bukan milik toko Anda.' },
        { status: 404 }
      );
    }

    // Jalankan dalam Transaksi Database (COMMIT / ROLLBACK) sesuai Fitur 28
    const hasilTransaksi = await withTransaction(async (conn) => {
      // 1. Kunci baris batch untuk update (FOR UPDATE)
      const [rows] = (await conn.query(
        'SELECT jumlah_stok FROM BATCH_STOK WHERE id_batch = ? FOR UPDATE',
        [batchId]
      )) as [any[], any];

      if (!rows || rows.length === 0) {
        throw new Error('Batch tidak ditemukan saat penguncian transaksi.');
      }

      const stokSaatIni = rows[0].jumlah_stok;

      if (jumlahTindak > stokSaatIni) {
        throw new Error(
          `Jumlah tindakan (${jumlahTindak}) melebihi sisa stok yang tersedia saat ini (${stokSaatIni}).`
        );
      }

      const stokSisa = stokSaatIni - jumlahTindak;

      // 2. Perbarui jumlah_stok pada BATCH_STOK
      await conn.query('UPDATE BATCH_STOK SET jumlah_stok = ? WHERE id_batch = ?', [
        stokSisa,
        batchId,
      ]);

      // 3. Masukkan riwayat ke tabel TINDAK_LANJUT (beserta stok_sisa & waktu_tindakan)
      const [insertResult] = (await conn.query(
        `INSERT INTO TINDAK_LANJUT 
           (id_batch, jenis_tindakan, jumlah, stok_sisa, waktu_tindakan, catatan)
         VALUES (?, ?, ?, ?, NOW(), ?)`,
        [batchId, jenis_tindakan, jumlahTindak, stokSisa, catatan?.trim() || null]
      )) as [any, any];

      // 4. Jika stok sisa = 0 (selesai), tandai notifikasi terkait sebagai terbaca
      if (stokSisa === 0) {
        await conn.query(
          'UPDATE NOTIFIKASI SET status_baca = TRUE WHERE id_batch = ?',
          [batchId]
        );
      }

      return {
        id_tindakan: insertResult.insertId,
        id_batch: batchId,
        jenis_tindakan,
        jumlah: jumlahTindak,
        stok_sebelumnya: stokSaatIni,
        stok_sisa: stokSisa,
      };
    });

    return NextResponse.json({
      success: true,
      pesan: `Tindakan ${jenis_tindakan.toUpperCase()} sebanyak ${jumlahTindak} unit berhasil dicatat dan stok telah diperbarui.`,
      data: hasilTransaksi,
    });
  } catch (error: any) {
    console.error('Error tindak lanjut transaksi:', error);
    return NextResponse.json(
      { success: false, pesan: error.message || 'Gagal memproses tindak lanjut.' },
      { status: 400 }
    );
  }
}
