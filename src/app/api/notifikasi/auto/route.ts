import { NextRequest, NextResponse } from 'next/server';
import { buatNotifikasiOtomatis, hitungNotifikasiBelumDibaca } from '@/lib/notifikasi-otomatis';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const idPengguna = Number(body.idPengguna) || 1; // default akun Bu Siti
    const force = Boolean(body.force);

    const hasil = await buatNotifikasiOtomatis(idPengguna, { force });
    const belumDibaca = await hitungNotifikasiBelumDibaca(idPengguna);

    return NextResponse.json({
      success: true,
      data: hasil,
      lencanaBelumDibaca: belumDibaca,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        pesan: error.message || 'Gagal memproses notifikasi otomatis.',
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idPengguna = Number(searchParams.get('idPengguna')) || 1;
    const belumDibaca = await hitungNotifikasiBelumDibaca(idPengguna);

    return NextResponse.json({
      success: true,
      idPengguna,
      belumDibaca,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, pesan: error.message },
      { status: 500 }
    );
  }
}
