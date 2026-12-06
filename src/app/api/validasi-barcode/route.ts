import { NextRequest, NextResponse } from 'next/server';
import { validasiBarcode } from '@/lib/validasi-ean13';

export async function POST(req: NextRequest) {
  try {
    const { barcode } = await req.json();

    if (!barcode) {
      return NextResponse.json(
        { success: false, pesan: 'Kode barcode wajib diisi.' },
        { status: 400 }
      );
    }

    const hasil = validasiBarcode(String(barcode));

    return NextResponse.json({
      success: hasil.valid,
      ...hasil,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, pesan: error.message },
      { status: 500 }
    );
  }
}
