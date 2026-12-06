import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query, execute } from '@/lib/db';

// GET /api/supplier -> Daftar supplier beserta jumlah batch yang menggunakan supplier tersebut (Fitur 18 & 36)
export async function GET() {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const suppliers = await query<any[]>(
      `SELECT 
        s.id_supplier, 
        s.nama_supplier, 
        s.kontak,
        COUNT(b.id_batch) as jumlah_batch
      FROM SUPPLIER s
      LEFT JOIN BATCH_STOK b ON s.id_supplier = b.id_supplier
      WHERE s.id_pengguna = ? 
      GROUP BY s.id_supplier, s.nama_supplier, s.kontak
      ORDER BY s.nama_supplier ASC`,
      [idPengguna]
    );

    return NextResponse.json({ success: true, suppliers });
  } catch (error: any) {
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}

// POST /api/supplier -> Tambah Supplier Baru (Fitur 17 & 18)
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { nama_supplier, kontak } = await req.json();

    const cleanNama = nama_supplier?.trim();
    if (!cleanNama || cleanNama.length < 2 || cleanNama.length > 100) {
      return NextResponse.json(
        { success: false, pesan: 'Nama supplier wajib diisi (2 sampai 100 karakter).' },
        { status: 400 }
      );
    }

    // Periksa keunikan nama supplier untuk pengguna ini (Fitur 18 & UNIQUE constraint)
    const existing = await query<any[]>(
      'SELECT id_supplier FROM SUPPLIER WHERE id_pengguna = ? AND nama_supplier = ? LIMIT 1',
      [idPengguna, cleanNama]
    );

    if (existing && existing.length > 0) {
      return NextResponse.json(
        {
          success: false,
          pesan: `Nama supplier sudah ada. Supplier "${cleanNama}" sudah pernah didaftarkan.`,
        },
        { status: 409 }
      );
    }

    const result = await execute(
      'INSERT INTO SUPPLIER (id_pengguna, nama_supplier, kontak) VALUES (?, ?, ?)',
      [idPengguna, cleanNama, kontak?.trim() || null]
    );

    return NextResponse.json({
      success: true,
      pesan: `Supplier "${cleanNama}" berhasil ditambahkan!`,
      supplier: {
        id_supplier: result.insertId,
        nama_supplier: cleanNama,
        kontak: kontak?.trim() || null,
        jumlah_batch: 0,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}

// PUT /api/supplier -> Ubah Data Supplier (Fitur 36)
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { id_supplier, nama_supplier, kontak } = await req.json();

    if (!id_supplier) {
      return NextResponse.json(
        { success: false, pesan: 'ID supplier wajib disertakan.' },
        { status: 400 }
      );
    }

    const cleanNama = nama_supplier?.trim();
    if (!cleanNama || cleanNama.length < 2 || cleanNama.length > 100) {
      return NextResponse.json(
        { success: false, pesan: 'Nama supplier wajib diisi (2 sampai 100 karakter).' },
        { status: 400 }
      );
    }

    const cleanKontak = kontak?.trim() || null;
    if (cleanKontak && cleanKontak.length > 50) {
      return NextResponse.json(
        { success: false, pesan: 'Kontak supplier maksimal 50 karakter.' },
        { status: 400 }
      );
    }

    // Pastikan supplier milik pengguna di sesi
    const existing = await query<any[]>(
      'SELECT id_supplier FROM SUPPLIER WHERE id_supplier = ? AND id_pengguna = ? LIMIT 1',
      [Number(id_supplier), idPengguna]
    );

    if (!existing || existing.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Supplier tidak ditemukan atau bukan milik toko Anda.' },
        { status: 404 }
      );
    }

    // Periksa keunikan nama baru (jangan bentrok dengan supplier lain milik pengguna)
    const duplicate = await query<any[]>(
      'SELECT id_supplier FROM SUPPLIER WHERE id_pengguna = ? AND nama_supplier = ? AND id_supplier != ? LIMIT 1',
      [idPengguna, cleanNama, Number(id_supplier)]
    );

    if (duplicate && duplicate.length > 0) {
      return NextResponse.json(
        {
          success: false,
          pesan: 'Nama supplier sudah ada',
        },
        { status: 409 }
      );
    }

    // Update supplier
    await execute(
      'UPDATE SUPPLIER SET nama_supplier = ?, kontak = ? WHERE id_supplier = ? AND id_pengguna = ?',
      [cleanNama, cleanKontak, Number(id_supplier), idPengguna]
    );

    return NextResponse.json({
      success: true,
      pesan: 'Data supplier diperbarui',
    });
  } catch (error: any) {
    console.error('Error PUT /api/supplier:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal memperbarui supplier: ' + error.message },
      { status: 500 }
    );
  }
}

// DELETE /api/supplier -> Hapus Supplier (Fitur 36 - ON DELETE SET NULL)
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { searchParams } = new URL(req.url);
    const idParam = searchParams.get('id');

    let idSupplier = idParam ? Number(idParam) : 0;
    if (!idSupplier) {
      try {
        const body = await req.json();
        idSupplier = Number(body.id_supplier);
      } catch {}
    }

    if (!idSupplier) {
      return NextResponse.json(
        { success: false, pesan: 'ID supplier wajib disertakan.' },
        { status: 400 }
      );
    }

    // Verifikasi kepemilikan supplier
    const existing = await query<any[]>(
      'SELECT id_supplier, nama_supplier FROM SUPPLIER WHERE id_supplier = ? AND id_pengguna = ? LIMIT 1',
      [idSupplier, idPengguna]
    );

    if (!existing || existing.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Supplier tidak ditemukan atau bukan milik toko Anda.' },
        { status: 404 }
      );
    }

    // Kosongkan supplier pada batch terkait (ON DELETE SET NULL)
    await execute('UPDATE BATCH_STOK SET id_supplier = NULL WHERE id_supplier = ?', [
      idSupplier,
    ]);

    // Hapus supplier
    await execute('DELETE FROM SUPPLIER WHERE id_supplier = ? AND id_pengguna = ?', [
      idSupplier,
      idPengguna,
    ]);

    return NextResponse.json({
      success: true,
      pesan: 'Supplier berhasil dihapus',
    });
  } catch (error: any) {
    console.error('Error DELETE /api/supplier:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal menghapus supplier: ' + error.message },
      { status: 500 }
    );
  }
}
