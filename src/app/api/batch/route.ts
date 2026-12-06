import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query, execute } from '@/lib/db';
import { kalkulasiStatusBatch } from '@/lib/kalkulasi-status';
import { buatNotifikasiOtomatis } from '@/lib/notifikasi-otomatis';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1; // default Bu Siti

    // Ambil ambang pengguna
    const userRows = await query<any[]>(
      'SELECT ambang_waspada, ambang_mendesak FROM PENGGUNA WHERE id_pengguna = ?',
      [idPengguna]
    );
    const ambangWaspada = userRows?.[0]?.ambang_waspada ?? 30;
    const ambangMendesak = userRows?.[0]?.ambang_mendesak ?? 7;

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get('mode') || 'all'; // 'summary', 'urgent_top3', 'all'
    const statusFilter = searchParams.get('status'); // 'kadaluarsa', 'mendesak', 'waspada', 'aman', 'habis'
    const search = searchParams.get('q')?.trim();
    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = 20; // Paginasi 20 baris sesuai Fitur 10

    // Pemicu Fitur 21 di latar belakang
    buatNotifikasiOtomatis(idPengguna).catch(() => {});

    // Ambil seluruh batch milik pengguna
    let sql = `
      SELECT 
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
        s.nama_supplier
      FROM BATCH_STOK b
      INNER JOIN PRODUK p ON b.id_produk = p.id_produk
      INNER JOIN KATEGORI k ON p.id_kategori = k.id_kategori
      LEFT JOIN SUPPLIER s ON b.id_supplier = s.id_supplier
      WHERE p.id_pengguna = ?
    `;
    const params: any[] = [idPengguna];

    if (search) {
      sql += ` AND (p.nama_produk LIKE ? OR p.kode_barcode LIKE ? OR b.kode_batch LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    const rows = await query<any[]>(sql, params);

    // Hitung status dinamis untuk setiap batch
    const batchesWithStatus = rows.map((b) => {
      const statusInfo = kalkulasiStatusBatch({
        tglKadaluarsa: b.tgl_kadaluarsa,
        jumlahStok: b.jumlah_stok,
        ambangWaspada,
        ambangMendesak,
      });
      return {
        ...b,
        ...statusInfo,
      };
    });

    // 1. Mode SUMMARY (Fitur 7: Kartu Expired, H-7, H-30)
    if (mode === 'summary') {
      const activeBatches = batchesWithStatus.filter((b) => b.jumlah_stok > 0);
      const totalExpired = activeBatches.filter((b) => b.status === 'kadaluarsa').length;
      const totalMendesak = activeBatches.filter((b) => b.status === 'mendesak').length;
      const totalWaspada = activeBatches.filter((b) => b.status === 'waspada').length;
      const totalAman = activeBatches.filter((b) => b.status === 'aman').length;
      const totalPerluPerhatian = totalExpired + totalMendesak + totalWaspada;

      return NextResponse.json({
        success: true,
        summary: {
          totalPerluPerhatian,
          totalExpired,
          totalMendesak,
          totalWaspada,
          totalAman,
          ambangMendesak,
          ambangWaspada,
        },
      });
    }

    // 2. Mode URGENT_TOP3 (Fitur 8: 3 Batch Teratas Paling Mendesak)
    if (mode === 'urgent_top3') {
      // Urutkan berdasarkan tingkatUrgensi ASC (1 = kadaluarsa, 2 = mendesak, 3 = waspada),
      // lalu sisaHari ASC
      const urgentBatches = batchesWithStatus
        .filter((b) => b.jumlah_stok > 0 && b.status !== 'aman')
        .sort((a, b) => {
          if (a.tingkatUrgensi !== b.tingkatUrgensi) {
            return a.tingkatUrgensi - b.tingkatUrgensi;
          }
          return a.sisaHari - b.sisaHari;
        })
        .slice(0, 3);

      return NextResponse.json({
        success: true,
        batches: urgentBatches,
      });
    }

    // 3. Mode ALL (Fitur 10: Lihat Semua Batch dengan Paginasi 20)
    let filtered = batchesWithStatus;
    if (statusFilter && statusFilter !== 'semua') {
      filtered = filtered.filter((b) => b.status === statusFilter);
    }

    const isExport = searchParams.get('export') === 'true';

    // Urutkan berdasarkan urgensi: aktif dulu (urgensi 1 -> 4), lalu habis (5), sisa hari paling sedikit dulu
    filtered.sort((a, b) => {
      if (a.tingkatUrgensi !== b.tingkatUrgensi) {
        return a.tingkatUrgensi - b.tingkatUrgensi;
      }
      return a.sisaHari - b.sisaHari;
    });

    const totalItems = filtered.length;
    const totalPages = isExport ? 1 : Math.ceil(totalItems / limit) || 1;
    const offset = (page - 1) * limit;
    const paginated = isExport ? filtered : filtered.slice(offset, offset + limit);

    return NextResponse.json({
      success: true,
      batches: paginated,
      pagination: {
        totalItems,
        totalPages,
        currentPage: isExport ? 1 : page,
        limit: isExport ? totalItems : limit,
      },
    });
  } catch (error: any) {
    console.error('Error GET /api/batch:', error);
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}

// POST /api/batch -> Simpan Batch Kardus Baru (Fitur 19)
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const {
      id_produk,
      id_supplier,
      jumlah_stok,
      tgl_kadaluarsa,
      tgl_masuk = new Date().toISOString().split('T')[0],
    } = await req.json();

    if (!id_produk || !jumlah_stok || !tgl_kadaluarsa) {
      return NextResponse.json(
        { success: false, pesan: 'Produk, jumlah isi kardus, dan tanggal kedaluwarsa wajib diisi.' },
        { status: 400 }
      );
    }

    // Validasi aturan CHECK tgl_kadaluarsa >= tgl_masuk
    if (new Date(tgl_kadaluarsa) < new Date(tgl_masuk)) {
      return NextResponse.json(
        {
          success: false,
          pesan: 'Tanggal kedaluwarsa tidak boleh lebih awal dari tanggal kardus masuk.',
        },
        { status: 400 }
      );
    }

    if (Number(jumlah_stok) <= 0) {
      return NextResponse.json(
        { success: false, pesan: 'Jumlah stok isi kardus minimal 1.' },
        { status: 400 }
      );
    }

    // Pastikan produk milik pengguna yang login
    const produkRows = await query<any[]>(
      'SELECT id_produk, nama_produk, satuan FROM PRODUK WHERE id_produk = ? AND id_pengguna = ?',
      [id_produk, idPengguna]
    );

    if (!produkRows || produkRows.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Produk tidak ditemukan atau bukan milik toko Anda.' },
        { status: 404 }
      );
    }

    // Generate kode_batch otomatis: BCH-nnnn (Fitur 19 & Kamus Data)
    const maxRow = await query<any[]>(
      "SELECT MAX(id_batch) as max_id FROM BATCH_STOK"
    );
    const nextNum = (maxRow?.[0]?.max_id || 0) + 1;
    const kodeBatch = `BCH-${String(nextNum).padStart(4, '0')}`;

    // Simpan ke database
    const result = await execute(
      `INSERT INTO BATCH_STOK 
         (id_produk, id_supplier, kode_batch, jumlah_stok, tgl_masuk, tgl_kadaluarsa)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        Number(id_produk),
        id_supplier ? Number(id_supplier) : null,
        kodeBatch,
        Number(jumlah_stok),
        tgl_masuk,
        tgl_kadaluarsa,
      ]
    );

    const newBatchId = result.insertId;

    // Picu pembuatan notifikasi otomatis langsung untuk batch ini
    buatNotifikasiOtomatis(idPengguna, { force: true }).catch(() => {});

    return NextResponse.json({
      success: true,
      pesan: `Batch baru ${kodeBatch} berhasil disimpan!`,
      batch: {
        id_batch: newBatchId,
        kode_batch: kodeBatch,
        nama_produk: produkRows[0].nama_produk,
        jumlah_stok: Number(jumlah_stok),
        satuan: produkRows[0].satuan,
        tgl_masuk,
        tgl_kadaluarsa,
      },
    });
  } catch (error: any) {
    console.error('Error POST /api/batch:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal menyimpan batch: ' + error.message },
      { status: 500 }
    );
  }
}
