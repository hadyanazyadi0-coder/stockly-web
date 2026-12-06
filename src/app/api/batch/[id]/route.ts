import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query, execute } from '@/lib/db';
import { kalkulasiStatusBatch } from '@/lib/kalkulasi-status';
import { buatNotifikasiOtomatis } from '@/lib/notifikasi-otomatis';

export async function GET(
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

    // Ambil ambang pengguna
    const userRows = await query<any[]>(
      'SELECT ambang_waspada, ambang_mendesak FROM PENGGUNA WHERE id_pengguna = ?',
      [idPengguna]
    );
    const ambangWaspada = userRows?.[0]?.ambang_waspada ?? 30;
    const ambangMendesak = userRows?.[0]?.ambang_mendesak ?? 7;

    // Ambil data batch (pastikan milik pengguna yang login)
    const batches = await query<any[]>(
      `SELECT 
        b.id_batch,
        b.kode_batch,
        b.jumlah_stok,
        b.tgl_masuk,
        b.tgl_kadaluarsa,
        p.id_produk,
        p.nama_produk,
        p.kode_barcode,
        p.satuan,
        k.nama_kategori,
        s.id_supplier,
        s.nama_supplier,
        s.kontak as kontak_supplier
      FROM BATCH_STOK b
      INNER JOIN PRODUK p ON b.id_produk = p.id_produk
      INNER JOIN KATEGORI k ON p.id_kategori = k.id_kategori
      LEFT JOIN SUPPLIER s ON b.id_supplier = s.id_supplier
      WHERE b.id_batch = ? AND p.id_pengguna = ?
      LIMIT 1`,
      [batchId, idPengguna]
    );

    if (!batches || batches.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Batch tidak ditemukan atau bukan milik toko Anda.' },
        { status: 404 }
      );
    }

    const batch = batches[0];
    const statusInfo = kalkulasiStatusBatch({
      tglKadaluarsa: batch.tgl_kadaluarsa,
      jumlahStok: batch.jumlah_stok,
      ambangWaspada,
      ambangMendesak,
    });

    // Ambil riwayat tindakan pada batch ini (TINDAK_LANJUT)
    const riwayat = await query<any[]>(
      `SELECT 
        id_tindakan,
        jenis_tindakan,
        jumlah,
        stok_sisa,
        waktu_tindakan,
        catatan
      FROM TINDAK_LANJUT
      WHERE id_batch = ?
      ORDER BY waktu_tindakan DESC`,
      [batchId]
    );

    // Ambil notifikasi terkait batch ini
    const notifikasi = await query<any[]>(
      `SELECT 
        id_notifikasi,
        jenis_pengingat,
        waktu_notifikasi,
        status_baca
      FROM NOTIFIKASI
      WHERE id_batch = ?
      ORDER BY waktu_notifikasi DESC`,
      [batchId]
    );

    return NextResponse.json({
      success: true,
      batch: {
        ...batch,
        ...statusInfo,
        riwayat,
        notifikasi,
      },
    });
  } catch (error: any) {
    console.error('Error GET /api/batch/[id]:', error);
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}

// PUT /api/batch/[id] -> Ubah data batch (Fitur 29)
export async function PUT(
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

    // Verifikasi kepemilikan batch
    const batchRows = await query<any[]>(
      `SELECT b.id_batch, b.tgl_masuk, b.tgl_kadaluarsa, b.jumlah_stok, b.id_supplier, p.id_pengguna
       FROM BATCH_STOK b
       JOIN PRODUK p ON b.id_produk = p.id_produk
       WHERE b.id_batch = ? AND p.id_pengguna = ?
       LIMIT 1`,
      [batchId, idPengguna]
    );

    if (!batchRows || batchRows.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Batch tidak ditemukan atau bukan milik toko Anda.' },
        { status: 404 }
      );
    }

    const currentBatch = batchRows[0];
    const body = await req.json();
    const { id_supplier, tgl_kadaluarsa, jumlah_stok } = body;

    // Periksa apakah batch sudah memiliki riwayat tindakan (Fitur 29.4 & 29.6)
    const tindakanRows = await query<any[]>(
      'SELECT COUNT(*) as jml FROM TINDAK_LANJUT WHERE id_batch = ?',
      [batchId]
    );
    const adaTindakan = (tindakanRows?.[0]?.jml ?? 0) > 0;

    // Aturan 1: jumlah_stok hanya dapat diubah bila belum ada tindakan
    if (adaTindakan && jumlah_stok !== undefined && Number(jumlah_stok) !== currentBatch.jumlah_stok) {
      return NextResponse.json(
        {
          success: false,
          pesan: 'Jumlah stok tidak dapat diubah karena batch sudah memiliki riwayat tindakan.',
        },
        { status: 400 }
      );
    }

    // Aturan 2: Validasi tanggal kedaluwarsa >= tanggal masuk
    if (!tgl_kadaluarsa) {
      return NextResponse.json(
        { success: false, pesan: 'Tanggal kedaluwarsa wajib diisi.' },
        { status: 400 }
      );
    }

    const tglMasukDate = new Date(currentBatch.tgl_masuk);
    const tglKadaluarsaDate = new Date(tgl_kadaluarsa);
    if (tglKadaluarsaDate < tglMasukDate) {
      return NextResponse.json(
        {
          success: false,
          pesan: 'Tanggal kedaluwarsa tidak boleh lebih awal dari tanggal kardus masuk.',
        },
        { status: 400 }
      );
    }

    const finalJumlahStok = adaTindakan
      ? currentBatch.jumlah_stok
      : Math.max(0, Number(jumlah_stok ?? currentBatch.jumlah_stok));

    const finalSupplierId =
      id_supplier === null || id_supplier === '' || id_supplier === undefined
        ? null
        : Number(id_supplier);

    // Update batch stok
    await execute(
      `UPDATE BATCH_STOK 
       SET id_supplier = ?, tgl_kadaluarsa = ?, jumlah_stok = ?
       WHERE id_batch = ?`,
      [finalSupplierId, tgl_kadaluarsa, finalJumlahStok, batchId]
    );

    // Hapus notifikasi lama batch agar Fitur 21 membuat ulang sesuai tanggal baru
    await execute('DELETE FROM NOTIFIKASI WHERE id_batch = ?', [batchId]);

    // Picu pembuatan notifikasi otomatis ulang
    try {
      await buatNotifikasiOtomatis(idPengguna);
    } catch (e) {
      console.warn('Gagal memicu notifikasi pasca ubah batch:', e);
    }

    return NextResponse.json({
      success: true,
      pesan: 'Data batch diperbarui',
    });
  } catch (error: any) {
    console.error('Error PUT /api/batch/[id]:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal memperbarui batch: ' + error.message },
      { status: 500 }
    );
  }
}

// DELETE /api/batch/[id] -> Hapus batch dengan aturan FK RESTRICT (Fitur 30)
export async function DELETE(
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

    // Verifikasi kepemilikan batch
    const batchRows = await query<any[]>(
      `SELECT b.id_batch, b.kode_batch, p.id_pengguna
       FROM BATCH_STOK b
       JOIN PRODUK p ON b.id_produk = p.id_produk
       WHERE b.id_batch = ? AND p.id_pengguna = ?
       LIMIT 1`,
      [batchId, idPengguna]
    );

    if (!batchRows || batchRows.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Batch tidak ditemukan atau bukan milik toko Anda.' },
        { status: 404 }
      );
    }

    // Periksa apakah batch sudah memiliki riwayat tindakan (FK RESTRICT Fitur 30.6)
    const tindakanRows = await query<any[]>(
      'SELECT COUNT(*) as jml FROM TINDAK_LANJUT WHERE id_batch = ?',
      [batchId]
    );

    const jumlahTindakan = tindakanRows?.[0]?.jml ?? 0;
    if (jumlahTindakan > 0) {
      return NextResponse.json(
        {
          success: false,
          pesan: 'Batch sudah memiliki riwayat tindakan dan tidak dapat dihapus',
        },
        { status: 409 }
      );
    }

    // Hapus notifikasi terkait batch terlebih dahulu (atau ON DELETE CASCADE)
    await execute('DELETE FROM NOTIFIKASI WHERE id_batch = ?', [batchId]);

    // Hapus baris batch
    await execute('DELETE FROM BATCH_STOK WHERE id_batch = ?', [batchId]);

    return NextResponse.json({
      success: true,
      pesan: 'Batch dihapus',
    });
  } catch (error: any) {
    console.error('Error DELETE /api/batch/[id]:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal menghapus batch: ' + error.message },
      { status: 500 }
    );
  }
}
