import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const kategori = await query<any[]>(
      'SELECT id_kategori, nama_kategori FROM KATEGORI ORDER BY id_kategori ASC'
    );
    return NextResponse.json({ success: true, kategori });
  } catch (error: any) {
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}
