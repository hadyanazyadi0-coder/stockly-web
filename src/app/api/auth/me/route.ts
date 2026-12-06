import { NextResponse } from 'next/server';
import { getSession, getAvatarInitials } from '@/lib/auth';
import { query } from '@/lib/db';
import { hitungNotifikasiBelumDibaca, buatNotifikasiOtomatis } from '@/lib/notifikasi-otomatis';

export async function GET() {
  try {
    let session = await getSession();

    // Jika belum login, gunakan akun default Bu Siti (id_pengguna: 1)
    if (!session) {
      const defaultUser = await query<any[]>(
        'SELECT id_pengguna, nama_pengguna, email, nama_toko, ambang_waspada, ambang_mendesak FROM PENGGUNA WHERE id_pengguna = 1 LIMIT 1'
      );
      if (defaultUser && defaultUser.length > 0) {
        session = defaultUser[0];
      }
    }

    if (!session) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }

    // Pemicu Fitur 21 (Pembuatan notifikasi otomatis) setiap kali memuat info pengguna / navigasi
    buatNotifikasiOtomatis(session.id_pengguna).catch(() => {});

    // Hitung lencana pengingat belum dibaca (Fitur 6)
    const belumDibaca = await hitungNotifikasiBelumDibaca(session.id_pengguna);

    return NextResponse.json({
      authenticated: true,
      user: {
        id_pengguna: session.id_pengguna,
        nama_pengguna: session.nama_pengguna,
        email: session.email,
        nama_toko: session.nama_toko,
        ambang_waspada: session.ambang_waspada,
        ambang_mendesak: session.ambang_mendesak,
        avatar_initials: getAvatarInitials(session.nama_pengguna),
      },
      lencanaBelumDibaca: belumDibaca,
    });
  } catch (error: any) {
    return NextResponse.json({ authenticated: false, error: error.message }, { status: 500 });
  }
}
