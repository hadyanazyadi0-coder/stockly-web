import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query, execute } from '@/lib/db';
import { buatNotifikasiOtomatis, hitungNotifikasiBelumDibaca } from '@/lib/notifikasi-otomatis';
import { hitungSisaHari, formatDeskripsiWaktu } from '@/lib/kalkulasi-status';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    // Picu Fitur 21 di latar belakang saat halaman pengingat dimuat
    await buatNotifikasiOtomatis(idPengguna).catch(() => {});

    const { searchParams } = new URL(req.url);
    const filterLevel = searchParams.get('filter'); // 'semua' | 'mendesak' | 'waspada' | 'kadaluarsa'

    let sql = `
      SELECT 
        n.id_notifikasi,
        n.id_batch,
        n.jenis_pengingat,
        n.waktu_notifikasi,
        n.status_baca,
        b.kode_batch,
        b.jumlah_stok,
        b.tgl_kadaluarsa,
        p.id_produk,
        p.nama_produk,
        p.satuan
      FROM NOTIFIKASI n
      INNER JOIN BATCH_STOK b ON n.id_batch = b.id_batch
      INNER JOIN PRODUK p ON b.id_produk = p.id_produk
      WHERE p.id_pengguna = ?
    `;
    const params: any[] = [idPengguna];

    if (filterLevel && filterLevel !== 'semua') {
      sql += ' AND n.jenis_pengingat = ?';
      params.push(filterLevel);
    }

    sql += ' ORDER BY n.waktu_notifikasi DESC, n.id_notifikasi DESC';

    const rows = await query<any[]>(sql, params);

    // Pengelompokan pengingat: 'Hari ini' dan 'Sebelumnya' (Fitur 23)
    const hariIniDate = new Date().toISOString().split('T')[0];

    const processed = rows.map((item) => {
      const sisa = hitungSisaHari(item.tgl_kadaluarsa);
      const tglNotif = new Date(item.waktu_notifikasi).toISOString().split('T')[0];
      const isHariIni = tglNotif === hariIniDate;

      return {
        ...item,
        status_baca: Boolean(item.status_baca),
        sisaHari: sisa,
        deskripsiWaktu: formatDeskripsiWaktu(sisa),
        isHariIni,
      };
    });

    const kelompokHariIni = processed.filter((item) => item.isHariIni);
    const kelompokSebelumnya = processed.filter((item) => !item.isHariIni);

    const lencanaBelumDibaca = await hitungNotifikasiBelumDibaca(idPengguna);

    return NextResponse.json({
      success: true,
      lencanaBelumDibaca,
      total: processed.length,
      kelompok: {
        hariIni: kelompokHariIni,
        sebelumnya: kelompokSebelumnya,
      },
    });
  } catch (error: any) {
    console.error('Error GET /api/pengingat:', error);
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}

// PATCH /api/pengingat -> Tandai Dibaca (Fitur 24)
export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { id_notifikasi, tandai_semua } = await req.json();

    if (tandai_semua) {
      // Tandai semua notifikasi milik pengguna ini sebagai dibaca
      await execute(
        `UPDATE NOTIFIKASI n
         INNER JOIN BATCH_STOK b ON n.id_batch = b.id_batch
         INNER JOIN PRODUK p ON b.id_produk = p.id_produk
         SET n.status_baca = TRUE
         WHERE p.id_pengguna = ? AND n.status_baca = FALSE`,
        [idPengguna]
      );
      return NextResponse.json({ success: true, pesan: 'Semua pengingat telah ditandai dibaca.' });
    }

    if (id_notifikasi) {
      await execute(
        `UPDATE NOTIFIKASI n
         INNER JOIN BATCH_STOK b ON n.id_batch = b.id_batch
         INNER JOIN PRODUK p ON b.id_produk = p.id_produk
         SET n.status_baca = TRUE
         WHERE n.id_notifikasi = ? AND p.id_pengguna = ?`,
        [Number(id_notifikasi), idPengguna]
      );
      return NextResponse.json({ success: true, pesan: 'Pengingat telah ditandai dibaca.' });
    }

    return NextResponse.json(
      { success: false, pesan: 'Parameter id_notifikasi atau tandai_semua wajib diberikan.' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Error PATCH /api/pengingat:', error);
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}
