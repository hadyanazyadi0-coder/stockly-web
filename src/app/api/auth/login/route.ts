import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { createSessionToken } from '@/lib/auth';
import { buatNotifikasiOtomatis } from '@/lib/notifikasi-otomatis';

export async function POST(req: NextRequest) {
  try {
    const { email, kata_sandi } = await req.json();

    if (!email || !kata_sandi) {
      return NextResponse.json(
        { success: false, pesan: 'Email dan kata sandi wajib diisi.' },
        { status: 400 }
      );
    }

    // Ambil data akun
    const users = await query<any[]>(
      `SELECT id_pengguna, nama_pengguna, email, kata_sandi, nama_toko, ambang_waspada, ambang_mendesak 
       FROM PENGGUNA 
       WHERE email = ? 
       LIMIT 1`,
      [email.trim().toLowerCase()]
    );

    // Pesan kesalahan seragam untuk email tidak terdaftar maupun kata sandi salah (Fitur 2.6 Aturan 2)
    const PESAN_GAGAL = 'Email atau kata sandi salah.';

    if (!users || users.length === 0) {
      return NextResponse.json({ success: false, pesan: PESAN_GAGAL }, { status: 401 });
    }

    const user = users[0];
    const match = await bcrypt.compare(kata_sandi, user.kata_sandi);

    if (!match) {
      return NextResponse.json({ success: false, pesan: PESAN_GAGAL }, { status: 401 });
    }

    // Buat token sesi
    const sessionToken = createSessionToken({
      id_pengguna: user.id_pengguna,
      email: user.email,
      nama_pengguna: user.nama_pengguna,
      nama_toko: user.nama_toko,
      ambang_waspada: user.ambang_waspada,
      ambang_mendesak: user.ambang_mendesak,
    });

    // Pemicu Fitur 21 di latar belakang saat login berhasil
    buatNotifikasiOtomatis(user.id_pengguna, { force: true }).catch((err) =>
      console.error('Error saat membuat notifikasi otomatis login:', err)
    );

    const response = NextResponse.json({
      success: true,
      pesan: `Selamat datang kembali, ${user.nama_pengguna}!`,
      user: {
        id_pengguna: user.id_pengguna,
        nama_pengguna: user.nama_pengguna,
        email: user.email,
        nama_toko: user.nama_toko,
      },
    });

    // Pasang cookie HTTP-only
    response.cookies.set('stockly_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 hari
    });

    return response;
  } catch (error: any) {
    console.error('Error login:', error);
    return NextResponse.json(
      { success: false, pesan: 'Terjadi kesalahan pada server: ' + error.message },
      { status: 500 }
    );
  }
}
