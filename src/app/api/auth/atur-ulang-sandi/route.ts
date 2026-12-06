import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { query, execute } from '@/lib/db';

// GET /api/auth/atur-ulang-sandi?token=... -> Validasi keabsahan token (Fitur 4)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token')?.trim();

    if (!token) {
      return NextResponse.json(
        { success: false, valid: false, pesan: 'Token tidak disertakan.' },
        { status: 400 }
      );
    }

    // Hash token asli dengan SHA-256 untuk pencarian di database (Fitur 4.2 Field 1)
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Cari token yang belum terpakai dan belum kedaluwarsa (waktu_kadaluarsa > NOW())
    const rows = await query<any[]>(
      `SELECT 
        t.id_token, 
        t.id_pengguna, 
        t.status_terpakai, 
        t.waktu_kadaluarsa,
        p.email,
        p.nama_pengguna
       FROM TOKEN_RESET_SANDI t
       JOIN PENGGUNA p ON t.id_pengguna = p.id_pengguna
       WHERE t.token_hash = ? AND t.status_terpakai = FALSE AND t.waktu_kadaluarsa > NOW()
       LIMIT 1`,
      [tokenHash]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          pesan: 'Tautan tidak valid atau sudah kedaluwarsa',
        },
        { status: 400 }
      );
    }

    const item = rows[0];
    return NextResponse.json({
      success: true,
      valid: true,
      email: item.email,
      nama_pengguna: item.nama_pengguna,
    });
  } catch (error: any) {
    console.error('Error GET /api/auth/atur-ulang-sandi:', error);
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}

// POST /api/auth/atur-ulang-sandi -> Simpan kata sandi baru (Fitur 4)
export async function POST(req: NextRequest) {
  try {
    const { token, kata_sandi_baru, konfirmasi_kata_sandi_baru } = await req.json();

    if (!token) {
      return NextResponse.json(
        { success: false, pesan: 'Token atur ulang wajib disertakan.' },
        { status: 400 }
      );
    }

    // Validasi aturan bisnis Fitur 4.2 & 4.6
    if (!kata_sandi_baru || kata_sandi_baru.length < 8) {
      return NextResponse.json(
        { success: false, pesan: 'Kata sandi baru minimal 8 karakter.' },
        { status: 400 }
      );
    }

    if (kata_sandi_baru !== konfirmasi_kata_sandi_baru) {
      return NextResponse.json(
        { success: false, pesan: 'Konfirmasi kata sandi tidak cocok.' },
        { status: 400 }
      );
    }

    // Hash token input untuk verifikasi
    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

    // Cari token di TOKEN_RESET_SANDI
    const rows = await query<any[]>(
      `SELECT id_token, id_pengguna, status_terpakai, waktu_kadaluarsa 
       FROM TOKEN_RESET_SANDI 
       WHERE token_hash = ? AND status_terpakai = FALSE AND waktu_kadaluarsa > NOW()
       LIMIT 1`,
      [tokenHash]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          pesan: 'Tautan tidak valid atau sudah kedaluwarsa',
        },
        { status: 400 }
      );
    }

    const tokenData = rows[0];

    // Hash kata sandi baru menggunakan bcrypt (cost 12)
    const saltRounds = 12;
    const hashSandiBaru = await bcrypt.hash(kata_sandi_baru, saltRounds);

    // 1. Perbarui kata sandi di PENGGUNA
    await execute(
      'UPDATE PENGGUNA SET kata_sandi = ? WHERE id_pengguna = ?',
      [hashSandiBaru, tokenData.id_pengguna]
    );

    // 2. Tandai token sebagai terpakai agar tidak dapat digunakan lagi
    await execute(
      'UPDATE TOKEN_RESET_SANDI SET status_terpakai = TRUE WHERE id_token = ?',
      [tokenData.id_token]
    );

    return NextResponse.json({
      success: true,
      pesan: 'Kata sandi berhasil diatur ulang. Silakan masuk menggunakan kata sandi baru Anda.',
    });
  } catch (error: any) {
    console.error('Error POST /api/auth/atur-ulang-sandi:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal mengatur ulang kata sandi: ' + error.message },
      { status: 500 }
    );
  }
}
