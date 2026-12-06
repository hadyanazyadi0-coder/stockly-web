'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';

interface ProdukItem {
  id_produk: number;
  kode_barcode: string;
  nama_produk: string;
  satuan: string;
  id_kategori: number;
  nama_kategori: string;
  jumlah_batch: number;
}

interface KategoriItem {
  id_kategori: number;
  nama_kategori: string;
}

export default function ProdukPage() {
  const [produkList, setProdukList] = useState<ProdukItem[]>([]);
  const [kategoriList, setKategoriList] = useState<KategoriItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Ubah Modal states
  const [editingProduk, setEditingProduk] = useState<ProdukItem | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editKategoriId, setEditKategoriId] = useState<number>(1);
  const [editSatuan, setEditSatuan] = useState('pcs');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  // Hapus Modal states
  const [deletingProduk, setDeletingProduk] = useState<ProdukItem | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadData = async () => {
    try {
      const [resProd, resKat] = await Promise.all([
        fetch('/api/produk'),
        fetch('/api/kategori'),
      ]);

      const dataProd = await resProd.json();
      const dataKat = await resKat.json();

      if (resProd.ok && dataProd.success) {
        setProdukList(dataProd.produk || []);
      }
      if (resKat.ok && dataKat.success) {
        setKategoriList(dataKat.kategori || []);
      }
    } catch (err) {
      console.error('Error loading produk data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenEdit = (p: ProdukItem) => {
    setEditingProduk(p);
    setEditNama(p.nama_produk);
    setEditKategoriId(p.id_kategori);
    setEditSatuan(p.satuan || 'pcs');
    setEditError('');
    setEditSuccess('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduk) return;

    setEditError('');
    setEditSuccess('');
    setEditSubmitting(true);

    try {
      const res = await fetch('/api/produk', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_produk: editingProduk.id_produk,
          nama_produk: editNama,
          id_kategori: editKategoriId,
          satuan: editSatuan,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setEditError(data.pesan || 'Gagal memperbarui produk.');
        return;
      }

      setEditSuccess('Produk berhasil diperbarui');
      await loadData();
      setTimeout(() => {
        setEditingProduk(null);
        setEditSuccess('');
      }, 1000);
    } catch (err: any) {
      setEditError('Terjadi kesalahan jaringan.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingProduk) return;

    setDeleteError('');
    setDeleteSubmitting(true);

    try {
      const res = await fetch(`/api/produk?id=${deletingProduk.id_produk}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setDeleteError(data.pesan || 'Gagal menghapus produk.');
        return;
      }

      await loadData();
      setDeletingProduk(null);
    } catch (err: any) {
      setDeleteError('Terjadi kesalahan jaringan saat menghapus produk.');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const filteredProduk = produkList.filter((p) => {
    const q = search.toLowerCase();
    return (
      p.nama_produk.toLowerCase().includes(q) ||
      p.kode_barcode.includes(q) ||
      p.nama_kategori.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Link href="/beranda" className="hover:text-emerald-700">
            Beranda
          </Link>
          <span>/</span>
          <span className="font-bold text-slate-800">Daftar Produk</span>
        </div>

        {/* Header Halaman */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl shadow-inner">
              🏷️
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Katalog Produk Toko
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Kelola nama, kategori, dan satuan produk terdaftar (Fitur 35).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/scan/produk-baru"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <span>+ Tambah Produk Baru</span>
            </Link>
          </div>
        </div>

        {/* Filter & Pencarian */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex items-center gap-3">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
              🔍
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari berdasarkan nama produk, barcode EAN-13, atau kategori..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs sm:text-sm text-slate-800"
            />
          </div>
          <span className="text-xs font-bold text-slate-500 whitespace-nowrap hidden sm:block">
            {filteredProduk.length} Produk
          </span>
        </div>

        {/* Tabel Daftar Produk */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              Memuat data produk toko...
            </div>
          ) : filteredProduk.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-xs space-y-2">
              <span className="text-3xl block">📦</span>
              <p className="font-bold">Tidak ada produk yang cocok dengan pencarian.</p>
              <Link
                href="/scan/produk-baru"
                className="inline-block mt-2 text-emerald-600 font-bold hover:underline"
              >
                + Tambah produk sekarang
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                    <th className="py-3 px-4">Nama Produk</th>
                    <th className="py-3 px-4">Kode Barcode (EAN-13)</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Satuan</th>
                    <th className="py-3 px-4 text-center">Batch Tercatat</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProduk.map((p) => (
                    <tr key={p.id_produk} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {p.nama_produk}
                      </td>
                      <td className="py-3 px-4 font-mono font-medium text-slate-600">
                        <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                          {p.kode_barcode}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium text-[11px]">
                          {p.nama_kategori}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-medium">
                        {p.satuan}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`font-mono font-bold px-2 py-0.5 rounded-full text-[11px] ${
                            p.jumlah_batch > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {p.jumlah_batch} batch
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-[11px] transition-colors"
                          >
                            ✏️ Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setDeletingProduk(p);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 font-bold text-[11px] transition-colors"
                          >
                            🗑️ Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Ubah Produk (Fitur 35) */}
        {editingProduk && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">✏️</span>
                  <h3 className="font-extrabold text-base text-slate-900">
                    Ubah Data Produk
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingProduk(null)}
                  className="text-slate-400 hover:text-slate-600 text-sm p-1 rounded-lg"
                >
                  ✕
                </button>
              </div>

              {editSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  ✓ {editSuccess}
                </div>
              )}

              {editError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  ⚠️ {editError}
                </div>
              )}

              <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
                {/* Barcode (Read-Only sesuai Fitur 35.6) */}
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Kode Barcode (EAN-13) - Tidak Dapat Diubah
                  </label>
                  <input
                    type="text"
                    disabled
                    value={editingProduk.kode_barcode}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 font-mono text-slate-600 font-bold cursor-not-allowed"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Barcode merupakan identitas unik global produk dan tidak dapat diubah.
                  </p>
                </div>

                {/* Nama Produk */}
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Nama Produk *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    value={editNama}
                    onChange={(e) => setEditNama(e.target.value)}
                    placeholder="Contoh: Aqua 600ml / Minyak Goreng 2L"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 font-medium"
                  />
                </div>

                {/* Kategori Produk */}
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Kategori *
                  </label>
                  <select
                    value={editKategoriId}
                    onChange={(e) => setEditKategoriId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                  >
                    {kategoriList.map((k) => (
                      <option key={k.id_kategori} value={k.id_kategori}>
                        {k.nama_kategori}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Satuan Produk */}
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Satuan * (pcs, botol, pack, karung, dll.)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={editSatuan}
                    onChange={(e) => setEditSatuan(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 font-medium"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProduk(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm disabled:opacity-50"
                  >
                    {editSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Hapus Produk (Fitur 35 - Aturan FK RESTRICT) */}
        {deletingProduk && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-2xl mx-auto">
                🗑️
              </div>

              <div className="text-center">
                <h3 className="text-base font-extrabold text-slate-900">
                  Konfirmasi Hapus Produk
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Produk: <span className="font-bold text-slate-800">{deletingProduk.nama_produk}</span> (
                  <span className="font-mono">{deletingProduk.kode_barcode}</span>)
                </p>
              </div>

              {deleteError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  ⚠️ {deleteError}
                </div>
              )}

              {deletingProduk.jumlah_batch > 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <span>🛑</span>
                    <span>Penghapusan Ditolak (Aturan FK RESTRICT)</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Produk ini masih memiliki <strong>{deletingProduk.jumlah_batch} batch kardus</strong> di gudang toko Anda. Sesuai spesifikasi basis data, produk tidak dapat dihapus sebelum seluruh batch terkait dihapus terlebih dahulu.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                  <p>
                    Apakah Anda yakin ingin menghapus produk ini dari katalog toko Anda?
                  </p>
                  <p className="text-[11px] text-red-600 font-semibold">
                    *Tindakan ini tidak dapat dibatalkan.
                  </p>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingProduk(null)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
                >
                  Tutup
                </button>
                {deletingProduk.jumlah_batch === 0 && (
                  <button
                    type="button"
                    disabled={deleteSubmitting}
                    onClick={handleDelete}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm disabled:opacity-50"
                  >
                    {deleteSubmitting ? 'Menghapus...' : 'Ya, Hapus Produk'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
