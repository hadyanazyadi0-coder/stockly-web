import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query, execute } from '@/lib/db';
import { validasiBarcode } from '@/lib/validasi-ean13';

// GET /api/produk?barcode=... -> Cari data produk berdasarkan barcode (Fitur 13)
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { searchParams } = new URL(req.url);
    const barcode = searchParams.get('barcode')?.trim();
    const id = searchParams.get('id')?.trim();

    if (id) {
      const produkRows = await query<any[]>(
        `SELECT 
          p.id_produk,
          p.kode_barcode,
          p.nama_produk,
          p.satuan,
          p.id_kategori,
          k.nama_kategori
        FROM PRODUK p
        INNER JOIN KATEGORI k ON p.id_kategori = k.id_kategori
        WHERE p.id_produk = ? AND p.id_pengguna = ?
        LIMIT 1`,
        [Number(id), idPengguna]
      );

      if (!produkRows || produkRows.length === 0) {
        return NextResponse.json({
          success: false,
          ditemukan: false,
          pesan: 'Produk tidak ditemukan.',
        }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        ditemukan: true,
        produk: produkRows[0],
      });
    }

    if (barcode) {
      // Validasi EAN-13 sebelum mencari ke database (Fitur 11 & Kamus Data)
      const validasi = validasiBarcode(barcode);
      if (!validasi.valid) {
        return NextResponse.json(
          {
            success: false,
            ditemukan: false,
            pesan: validasi.pesan,
          },
          { status: 400 }
        );
      }

      // Cari di tabel PRODUK milik pengguna
      const produkRows = await query<any[]>(
        `SELECT 
          p.id_produk,
          p.kode_barcode,
          p.nama_produk,
          p.satuan,
          p.id_kategori,
          k.nama_kategori
        FROM PRODUK p
        INNER JOIN KATEGORI k ON p.id_kategori = k.id_kategori
        WHERE p.kode_barcode = ? AND p.id_pengguna = ?
        LIMIT 1`,
        [barcode, idPengguna]
      );

      if (!produkRows || produkRows.length === 0) {
        return NextResponse.json({
          success: true,
          ditemukan: false,
          pesan: 'Produk dengan barcode ini belum terdaftar di toko Anda.',
          barcode,
        });
      }

      return NextResponse.json({
        success: true,
        ditemukan: true,
        produk: produkRows[0],
      });
    }

    // Jika tanpa parameter barcode, kembalikan daftar seluruh produk pengguna beserta jumlah batch
    const allProducts = await query<any[]>(
      `SELECT 
        p.id_produk,
        p.kode_barcode,
        p.nama_produk,
        p.satuan,
        p.id_kategori,
        k.nama_kategori,
        COUNT(b.id_batch) as jumlah_batch
      FROM PRODUK p
      INNER JOIN KATEGORI k ON p.id_kategori = k.id_kategori
      LEFT JOIN BATCH_STOK b ON p.id_produk = b.id_produk
      WHERE p.id_pengguna = ?
      GROUP BY p.id_produk, p.kode_barcode, p.nama_produk, p.satuan, p.id_kategori, k.nama_kategori
      ORDER BY p.nama_produk ASC`,
      [idPengguna]
    );

    return NextResponse.json({ success: true, produk: allProducts });
  } catch (error: any) {
    console.error('Error GET /api/produk:', error);
    return NextResponse.json({ success: false, pesan: error.message }, { status: 500 });
  }
}

// POST /api/produk -> Tambah Produk Baru (Fitur 16)
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { nama_produk, kode_barcode, id_kategori, satuan = 'pcs' } = await req.json();

    if (!nama_produk || !kode_barcode || !id_kategori) {
      return NextResponse.json(
        { success: false, pesan: 'Nama produk, barcode, dan kategori wajib diisi.' },
        { status: 400 }
      );
    }

    // Validasi format barcode
    const validasi = validasiBarcode(kode_barcode.trim());
    if (!validasi.valid) {
      return NextResponse.json(
        { success: false, pesan: validasi.pesan },
        { status: 400 }
      );
    }

    // Periksa apakah barcode sudah pernah didaftarkan oleh toko ini (UNIQUE constraint)
    const existing = await query<any[]>(
      'SELECT id_produk FROM PRODUK WHERE id_pengguna = ? AND kode_barcode = ? LIMIT 1',
      [idPengguna, kode_barcode.trim()]
    );

    if (existing && existing.length > 0) {
      return NextResponse.json(
        {
          success: false,
          pesan: 'Produk dengan barcode ini sudah ada di toko Anda.',
        },
        { status: 409 }
      );
    }

    const result = await execute(
      `INSERT INTO PRODUK (id_pengguna, id_kategori, kode_barcode, nama_produk, satuan)
       VALUES (?, ?, ?, ?, ?)`,
      [
        idPengguna,
        Number(id_kategori),
        kode_barcode.trim(),
        nama_produk.trim(),
        satuan.trim() || 'pcs',
      ]
    );

    // Ambil produk yang baru dibuat
    const newProduk = await query<any[]>(
      `SELECT p.id_produk, p.kode_barcode, p.nama_produk, p.satuan, k.nama_kategori
       FROM PRODUK p
       INNER JOIN KATEGORI k ON p.id_kategori = k.id_kategori
       WHERE p.id_produk = ?`,
      [result.insertId]
    );

    return NextResponse.json({
      success: true,
      pesan: `Produk "${nama_produk}" berhasil didaftarkan!`,
      produk: newProduk[0],
    });
  } catch (error: any) {
    console.error('Error POST /api/produk:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal menambah produk: ' + error.message },
      { status: 500 }
    );
  }
}

// PUT /api/produk -> Ubah data produk (Fitur 35)
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { id_produk, nama_produk, id_kategori, satuan } = await req.json();

    if (!id_produk) {
      return NextResponse.json(
        { success: false, pesan: 'ID produk wajib disertakan.' },
        { status: 400 }
      );
    }

    // Validasi aturan bisnis Fitur 35.6:
    // 1. nama_produk: wajib; 2 sampai 150 karakter
    // 2. satuan: wajib; maksimal 20 karakter
    // 3. kode_barcode: tidak dapat diubah
    const cleanNama = nama_produk?.trim();
    if (!cleanNama || cleanNama.length < 2 || cleanNama.length > 150) {
      return NextResponse.json(
        { success: false, pesan: 'Nama produk wajib diisi (2 sampai 150 karakter).' },
        { status: 400 }
      );
    }

    const cleanSatuan = satuan?.trim();
    if (!cleanSatuan || cleanSatuan.length > 20) {
      return NextResponse.json(
        { success: false, pesan: 'Satuan produk wajib diisi (maksimal 20 karakter).' },
        { status: 400 }
      );
    }

    // Pastikan produk milik pengguna di sesi
    const existing = await query<any[]>(
      'SELECT id_produk FROM PRODUK WHERE id_produk = ? AND id_pengguna = ? LIMIT 1',
      [Number(id_produk), idPengguna]
    );

    if (!existing || existing.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Produk tidak ditemukan atau bukan milik toko Anda.' },
        { status: 404 }
      );
    }

    // Update produk
    await execute(
      `UPDATE PRODUK 
       SET nama_produk = ?, id_kategori = ?, satuan = ?
       WHERE id_produk = ? AND id_pengguna = ?`,
      [cleanNama, Number(id_kategori), cleanSatuan, Number(id_produk), idPengguna]
    );

    return NextResponse.json({
      success: true,
      pesan: 'Produk berhasil diperbarui',
    });
  } catch (error: any) {
    console.error('Error PUT /api/produk:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal memperbarui produk: ' + error.message },
      { status: 500 }
    );
  }
}

// DELETE /api/produk -> Hapus produk dengan aturan FK RESTRICT (Fitur 35)
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    const idPengguna = session?.id_pengguna || 1;

    const { searchParams } = new URL(req.url);
    const idParam = searchParams.get('id');

    let idProduk = idParam ? Number(idParam) : 0;
    if (!idProduk) {
      try {
        const body = await req.json();
        idProduk = Number(body.id_produk);
      } catch {}
    }

    if (!idProduk) {
      return NextResponse.json(
        { success: false, pesan: 'ID produk wajib disertakan.' },
        { status: 400 }
      );
    }

    // Verifikasi kepemilikan produk
    const existing = await query<any[]>(
      'SELECT id_produk, nama_produk FROM PRODUK WHERE id_produk = ? AND id_pengguna = ? LIMIT 1',
      [idProduk, idPengguna]
    );

    if (!existing || existing.length === 0) {
      return NextResponse.json(
        { success: false, pesan: 'Produk tidak ditemukan atau bukan milik toko Anda.' },
        { status: 404 }
      );
    }

    // Syarat Hapus Fitur 35.6:
    // "Hanya bila tidak ada BATCH_STOK dengan id_produk tersebut (FK RESTRICT)"
    const batchRows = await query<any[]>(
      'SELECT COUNT(*) as jml FROM BATCH_STOK WHERE id_produk = ?',
      [idProduk]
    );

    const jumlahBatch = batchRows?.[0]?.jml ?? 0;
    if (jumlahBatch > 0) {
      return NextResponse.json(
        {
          success: false,
          pesan: 'Produk masih memiliki batch dan tidak dapat dihapus',
        },
        { status: 409 }
      );
    }

    // Hapus produk
    await execute('DELETE FROM PRODUK WHERE id_produk = ? AND id_pengguna = ?', [
      idProduk,
      idPengguna,
    ]);

    return NextResponse.json({
      success: true,
      pesan: 'Produk berhasil dihapus',
    });
  } catch (error: any) {
    console.error('Error DELETE /api/produk:', error);
    return NextResponse.json(
      { success: false, pesan: 'Gagal menghapus produk: ' + error.message },
      { status: 500 }
    );
  }
}
