import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query, execute } from '@/lib/db';
import { buatNotifikasiOtomatis } from '@/lib/notifikasi-otomatis';

// GET /api/pengaturan -> Ambil ambang saat ini milik pengguna (Fitur 34)
export async function GET() {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const rows = await query<any[]>(
      `SELECT id_pengguna, nama_pengguna, email, nama_toko, ambang_waspada, ambang_mendesak 
       FROM PENGGUNA 
       WHERE id_pengguna = ? 
       LIMIT 1`,
      [idPengguna]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Data pengguna tidak ditemukan.' },
        { status: 404 }
      );
    }

    const user = rows[0];
    return NextResponse.json({
      success: true,
      pengaturan: {
        id_pengguna: user.id_pengguna,
        nama_pengguna: user.nama_pengguna,
        email: user.email,
        nama_toko: user.nama_toko,
        ambang_waspada: user.ambang_waspada,
        ambang_mendesak: user.ambang_mendesak,
      },
    });
  } catch (error: any) {
    console.error('Error GET /api/pengaturan:', error);
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}

// PUT /api/pengaturan -> Simpan perubahan ambang batas peringatan (Fitur 34)
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const body = await req.json();
    const ambangWaspada = Number(body.ambang_waspada);
    const ambangMendesak = Number(body.ambang_mendesak);

    // Validasi aturan bisnis Fitur 34.6 & Check Constraint DB:
    // 1. Bilangan bulat positif
    // 2. ambang_mendesak >= 1
    // 3. ambang_waspada > ambang_mendesak
    // 4. Rentang realistis (misal <= 365)
    if (isNaN(ambangWaspada) || isNaN(ambangMendesak)) {
      return NextResponse.json(
        { success: false, pesan: 'Nilai ambang waspada dan mendesak harus berupa angka bulat.' },
        { status: 400 }
      );
    }

    if (ambangMendesak < 1) {
      return NextResponse.json(
        { success: false, pesan: 'Ambang batas mendesak minimal bernilai 1 hari (H-1).' },
        { status: 400 }
      );
    }

    if (ambangWaspada <= ambangMendesak) {
      return NextResponse.json(
        {
          success: false,
          pesan: `Ambang waspada (${ambangWaspada} hari) harus lebih besar dari ambang mendesak (${ambangMendesak} hari).`,
        },
        { status: 400 }
      );
    }

    if (ambangWaspada > 365 || ambangMendesak > 365) {
      return NextResponse.json(
        { success: false, pesan: 'Ambang batas peringatan maksimal adalah 365 hari (1 tahun).' },
        { status: 400 }
      );
    }

    // Eksekusi pembaruan ke tabel PENGGUNA
    await execute(
      `UPDATE PENGGUNA 
       SET ambang_waspada = ?, ambang_mendesak = ? 
       WHERE id_pengguna = ?`,
      [ambangWaspada, ambangMendesak, idPengguna]
    );

    // Jalankan pemeriksaan pengingat otomatis (Fitur 21) dengan ambang baru
    try {
      await buatNotifikasiOtomatis(idPengguna);
    } catch (notifErr) {
      console.warn('Gagal memperbarui notifikasi otomatis pasca ubah ambang:', notifErr);
    }

    return NextResponse.json({
      success: true,
      pesan: 'Pengaturan disimpan',
      ambang_waspada: ambangWaspada,
      ambang_mendesak: ambangMendesak,
    });
  } catch (error: any) {
    console.error('Error PUT /api/pengaturan:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal menyimpan pengaturan: ' + error.message },
      { status: 500 }
    );
  }
}
