import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query, execute } from '@/lib/db';
import { createSessionToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const {
      nama_pengguna,
      email,
      kata_sandi,
      nama_toko,
      ambang_waspada = 30,
      ambang_mendesak = 7,
    } = await req.json();

    if (!nama_pengguna || !email || !kata_sandi || !nama_toko) {
      return NextResponse.json(
        { success: false, pesan: 'Semua kolom wajib diisi.' },
        { status: 400 }
      );
    }

    if (kata_sandi.length < 8) {
      return NextResponse.json(
        { success: false, pesan: 'Kata sandi minimal harus 8 karakter.' },
        { status: 400 }
      );
    }

    if (ambang_mendesak < 1 || ambang_waspada <= ambang_mendesak) {
      return NextResponse.json(
        {
          success: false,
          pesan: 'Ambang waspada harus lebih besar daripada ambang mendesak (minimal 1 hari).',
        },
        { status: 400 }
      );
    }

    // Cek apakah email sudah terdaftar
    const existing = await query<any[]>(
      'SELECT id_pengguna FROM PENGGUNA WHERE email = ? LIMIT 1',
      [email.trim().toLowerCase()]
    );

    if (existing && existing.length > 0) {
      return NextResponse.json(
        { success: false, pesan: 'Email ini sudah terdaftar. Silakan gunakan email lain atau masuk.' },
        { status: 409 }
      );
    }

    // Hash kata sandi dengan bcrypt (cost 12)
    const hashSandi = await bcrypt.hash(kata_sandi, 12);

    const result = await execute(
      `INSERT INTO PENGGUNA 
         (nama_pengguna, email, kata_sandi, nama_toko, ambang_waspada, ambang_mendesak)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        nama_pengguna.trim(),
        email.trim().toLowerCase(),
        hashSandi,
        nama_toko.trim(),
        Number(ambang_waspada),
        Number(ambang_mendesak),
      ]
    );

    const newUserId = result.insertId;

    // Buat token sesi langsung
    const sessionToken = createSessionToken({
      id_pengguna: newUserId,
      email: email.trim().toLowerCase(),
      nama_pengguna: nama_pengguna.trim(),
      nama_toko: nama_toko.trim(),
      ambang_waspada: Number(ambang_waspada),
      ambang_mendesak: Number(ambang_mendesak),
    });

    const response = NextResponse.json({
      success: true,
      pesan: 'Pendaftaran akun toko berhasil!',
      user: {
        id_pengguna: newUserId,
        nama_pengguna: nama_pengguna.trim(),
        email: email.trim().toLowerCase(),
        nama_toko: nama_toko.trim(),
      },
    });

    response.cookies.set('stockly_session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error: any) {
    console.error('Error registrasi:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal mendaftar: ' + error.message },
      { status: 500 }
    );
  }
}
