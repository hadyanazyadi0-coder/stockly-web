import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { searchParams } = new URL(req.url);
    const filterJenis = searchParams.get('jenis'); // 'semua' | 'diskon' | 'retur' | 'dibuang'
    const filterBulan = searchParams.get('bulan'); // 'YYYY-MM'

    let sql = `
      SELECT 
        tl.id_tindakan,
        tl.id_batch,
        tl.jenis_tindakan,
        tl.jumlah,
        tl.stok_sisa,
        tl.waktu_tindakan,
        tl.catatan,
        b.kode_batch,
        b.tgl_kadaluarsa,
        p.id_produk,
        p.nama_produk,
        p.satuan,
        k.nama_kategori
      FROM TINDAK_LANJUT tl
      INNER JOIN BATCH_STOK b ON tl.id_batch = b.id_batch
      INNER JOIN PRODUK p ON b.id_produk = p.id_produk
      INNER JOIN KATEGORI k ON p.id_kategori = k.id_kategori
      WHERE p.id_pengguna = ?
    `;
    const params: any[] = [idPengguna];

    if (filterJenis && filterJenis !== 'semua') {
      sql += ' AND tl.jenis_tindakan = ?';
      params.push(filterJenis);
    }

    if (filterBulan) {
      sql += " AND DATE_FORMAT(tl.waktu_tindakan, '%Y-%m') = ?";
      params.push(filterBulan);
    }

    sql += ' ORDER BY tl.waktu_tindakan DESC, tl.id_tindakan DESC';

    const rows = await query<any[]>(sql, params);

    // Ambil ringkasan bulanan (Fitur 31)
    const summaryRows = await query<any[]>(
      `SELECT 
         COUNT(*) as total_tindakan,
         COALESCE(SUM(tl.jumlah), 0) as total_unit,
         COUNT(CASE WHEN tl.jenis_tindakan = 'diskon' THEN 1 END) as total_diskon,
         COUNT(CASE WHEN tl.jenis_tindakan = 'retur' THEN 1 END) as total_retur,
         COUNT(CASE WHEN tl.jenis_tindakan = 'dibuang' THEN 1 END) as total_dibuang
       FROM TINDAK_LANJUT tl
       INNER JOIN BATCH_STOK b ON tl.id_batch = b.id_batch
       INNER JOIN PRODUK p ON b.id_produk = p.id_produk
       WHERE p.id_pengguna = ?
         AND MONTH(tl.waktu_tindakan) = MONTH(CURRENT_DATE())
         AND YEAR(tl.waktu_tindakan) = YEAR(CURRENT_DATE())`,
      [idPengguna]
    );

    // Ambil tren tindakan bulanan 6 bulan terakhir untuk grafik analitik Beranda
    const trendRows = await query<any[]>(
      `SELECT 
         DATE_FORMAT(tl.waktu_tindakan, '%Y-%m') as bulan,
         COUNT(CASE WHEN tl.jenis_tindakan = 'diskon' THEN 1 END) as diskon,
         COUNT(CASE WHEN tl.jenis_tindakan = 'retur' THEN 1 END) as retur,
         COUNT(CASE WHEN tl.jenis_tindakan = 'dibuang' THEN 1 END) as dibuang,
         COALESCE(SUM(tl.jumlah), 0) as total_unit
       FROM TINDAK_LANJUT tl
       INNER JOIN BATCH_STOK b ON tl.id_batch = b.id_batch
       INNER JOIN PRODUK p ON b.id_produk = p.id_produk
       WHERE p.id_pengguna = ?
         AND tl.waktu_tindakan >= DATE_SUB(DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01'), INTERVAL 5 MONTH)
       GROUP BY DATE_FORMAT(tl.waktu_tindakan, '%Y-%m')
       ORDER BY bulan ASC`,
      [idPengguna]
    );

    return NextResponse.json({
      success: true,
      data: rows,
      summaryBulanIni: summaryRows?.[0] || {
        total_tindakan: 0,
        total_unit: 0,
        total_diskon: 0,
        total_retur: 0,
        total_dibuang: 0,
      },
      trendBulanan: trendRows || [],
    });
  } catch (error: any) {
    console.error('Error GET /api/riwayat:', error);
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}
