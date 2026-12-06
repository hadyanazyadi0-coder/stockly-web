'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { validasiBarcode } from '@/lib/validasi-ean13';

interface Kategori {
  id_kategori: number;
  nama_kategori: string;
}

function ProdukBaruContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialBarcode = searchParams.get('barcode') || '';

  const [barcode, setBarcode] = useState(initialBarcode);
  const [namaProduk, setNamaProduk] = useState('');
  const [satuan, setSatuan] = useState('pcs');
  const [idKategori, setIdKategori] = useState<number | ''>('');
  const [kategoriList, setKategoriList] = useState<Kategori[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadKategori() {
      try {
        const res = await fetch('/api/kategori');
        if (res.ok) {
          const data = await res.json();
          if (data.kategori) {
            setKategoriList(data.kategori);
            if (data.kategori.length > 0) {
              setIdKategori(data.kategori[0].id_kategori);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    }
    loadKategori();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validasi barcode
    const val = validasiBarcode(barcode);
    if (!val.valid) {
      setError(`Barcode tidak valid: ${val.pesan}`);
      return;
    }

    if (!namaProduk.trim()) {
      setError('Nama produk wajib diisi.');
      return;
    }

    if (!idKategori) {
      setError('Pilih kategori produk.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/produk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kode_barcode: barcode.trim(),
          nama_produk: namaProduk.trim(),
          satuan: satuan.trim() || 'pcs',
          id_kategori: Number(idKategori),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.pesan || 'Gagal menyimpan produk baru.');
        setLoading(false);
        return;
      }

      // Produk berhasil disimpan -> langsung lanjut ke input kardus
      router.push(`/scan/data-kardus/${data.produk.id_produk}`);
    } catch (err: any) {
      setError('Terjadi masalah jaringan saat menyimpan produk.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-6 sm:p-8">
          <div className="mb-6">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
              Langkah 1 dari 2
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              Tambah Produk Baru ke Katalog
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Daftarkan identitas produk sembako untuk barcode ini sebelum mencatat kardus batch.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-start gap-2">
              <span className="font-bold">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Kode Barcode (EAN-13)
              </label>
              <input
                type="text"
                required
                value={barcode}
                onChange={(e) => setBarcode(e.target.value.replace(/\D/g, ''))}
                maxLength={14}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-800 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-[11px] text-slate-400 mt-0.5 block">
                13 digit terverifikasi EAN-13
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Nama Produk Sembako
              </label>
              <input
                type="text"
                required
                value={namaProduk}
                onChange={(e) => setNamaProduk(e.target.value)}
                placeholder="Contoh: Indomie Goreng Spesial 85g"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Kategori Produk
                </label>
                <select
                  required
                  value={idKategori}
                  onChange={(e) => setIdKategori(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900 bg-white"
                >
                  {kategoriList.map((kat) => (
                    <option key={kat.id_kategori} value={kat.id_kategori}>
                      {kat.nama_kategori}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Satuan Isi (Retail)
                </label>
                <input
                  type="text"
                  required
                  value={satuan}
                  onChange={(e) => setSatuan(e.target.value)}
                  placeholder="pcs / botol / bungkus"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="pt-4 flex gap-3">
              <button
                type="button"
                onClick={() => router.push('/scan')}
                className="flex-1 py-3 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs sm:text-sm hover:bg-slate-100 transition-colors"
              >
                ← Kembali ke Scan
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-4 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 text-xs sm:text-sm"
              >
                {loading ? 'Menyimpan Produk...' : 'Simpan & Lanjut Input Kardus →'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function ProdukBaruPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Memuat form produk...</div>}>
      <ProdukBaruContent />
    </Suspense>
  );
}
