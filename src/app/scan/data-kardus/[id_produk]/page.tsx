'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';

interface Produk {
  id_produk: number;
  nama_produk: string;
  kode_barcode: string;
  satuan: string;
  nama_kategori: string;
}

interface Supplier {
  id_supplier: number;
  nama_supplier: string;
  kontak: string;
}

export default function DataKardusPage() {
  const router = useRouter();
  const params = useParams();
  const idProduk = Number(params?.id_produk);

  const [produk, setProduk] = useState<Produk | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<number | ''>('');

  // Form states
  const todayIso = new Date().toISOString().split('T')[0];
  const [tglMasuk] = useState(todayIso); // Readonly per Fitur 18
  const [tglKadaluarsa, setTglKadaluarsa] = useState('');
  const [jumlahStok, setJumlahStok] = useState<number>(24);

  // Inline supplier modal state (Fitur 17)
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierKontak, setNewSupplierKontak] = useState('');
  const [savingSupplier, setSavingSupplier] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);

        // Load produk info
        const prodRes = await fetch(`/api/produk?id=${idProduk}`);
        if (prodRes.ok) {
          const pd = await prodRes.json();
          if (pd.produk) setProduk(pd.produk);
        }

        // Load suppliers
        const supRes = await fetch('/api/supplier');
        if (supRes.ok) {
          const sd = await supRes.json();
          if (sd.suppliers) {
            setSuppliers(sd.suppliers);
            if (sd.suppliers.length > 0) {
              setSelectedSupplier(sd.suppliers[0].id_supplier);
            }
          }
        }
      } catch (err) {
        console.error('Error loading data kardus:', err);
      } finally {
        setLoading(false);
      }
    }

    if (idProduk) {
      loadInitialData();
    }
  }, [idProduk]);

  // Handle Tambah Supplier Baru Secara Inline (Fitur 17)
  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplierName.trim()) return;

    setSavingSupplier(true);
    try {
      const res = await fetch('/api/supplier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_supplier: newSupplierName.trim(),
          kontak: newSupplierKontak.trim() || null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.supplier) {
        setSuppliers((prev) => [...prev, data.supplier]);
        setSelectedSupplier(data.supplier.id_supplier);
        setShowSupplierModal(false);
        setNewSupplierName('');
        setNewSupplierKontak('');
      } else {
        alert(data.pesan || 'Gagal menambahkan supplier.');
      }
    } catch (err) {
      alert('Terjadi kesalahan saat menambahkan supplier.');
    } finally {
      setSavingSupplier(false);
    }
  };

  // Submit Simpan Batch Kardus (Fitur 19)
  const handleSubmitBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (jumlahStok <= 0) {
      setError('Jumlah isi kardus minimal 1.');
      return;
    }

    if (!tglKadaluarsa) {
      setError('Tanggal kedaluwarsa wajib dipilih.');
      return;
    }

    // Validasi aturan CHECK: tgl_kadaluarsa >= tgl_masuk
    if (new Date(tglKadaluarsa) < new Date(tglMasuk)) {
      setError('Tanggal kedaluwarsa tidak boleh lebih awal dari tanggal kardus masuk.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_produk: idProduk,
          id_supplier: selectedSupplier ? Number(selectedSupplier) : null,
          jumlah_stok: Number(jumlahStok),
          tgl_masuk: tglMasuk,
          tgl_kadaluarsa: tglKadaluarsa,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.pesan || 'Gagal menyimpan batch.');
        setSubmitting(false);
        return;
      }

      // Berhasil -> arahkan ke halaman konfirmasi tersimpan (Fitur 20)
      router.push(`/scan/tersimpan/${data.batch.id_batch}`);
    } catch (err: any) {
      setError('Terjadi masalah jaringan saat menyimpan batch.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
          Memuat data produk...
        </div>
      </div>
    );
  }

  if (!produk) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <p className="text-red-600 font-bold mb-3">Produk tidak ditemukan.</p>
          <button
            onClick={() => router.push('/scan')}
            className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold"
          >
            ← Kembali ke Pindai Barcode
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-6 sm:p-8">
          {/* Header */}
          <div className="mb-6">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
              Langkah 2 dari 2: Input Data Kardus
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
              Detail Batch Barang Masuk
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Lengkapi informasi isi kardus dan tanggal kedaluwarsa untuk menghasilkan kode batch baru.
            </p>
          </div>

          {/* Ringkasan Produk Terpilih */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 mb-6 flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Produk Terpilih
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
                {produk.nama_produk}
              </h2>
              <div className="flex items-center gap-2 mt-1 text-xs text-slate-600">
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200 font-semibold">
                  {produk.kode_barcode}
                </span>
                <span>• {produk.nama_kategori}</span>
                <span>• Satuan: {produk.satuan}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.push('/scan')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline shrink-0 mt-1"
            >
              Ganti Produk
            </button>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-start gap-2">
              <span className="font-bold">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Form Batch Kardus */}
          <form onSubmit={handleSubmitBatch} className="space-y-5">
            {/* Supplier Section (Fitur 17) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Supplier / Pemasok
                </label>
                <button
                  type="button"
                  onClick={() => setShowSupplierModal(true)}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <span>+ Tambah Supplier Baru</span>
                </button>
              </div>
              <select
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value ? Number(e.target.value) : '')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900 bg-white"
              >
                <option value="">-- Tanpa Supplier (Opsional) --</option>
                {suppliers.map((sup) => (
                  <option key={sup.id_supplier} value={sup.id_supplier}>
                    {sup.nama_supplier} {sup.kontak ? `(${sup.kontak})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Jumlah Isi Kardus dengan Tombol +/- (Fitur 15) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Jumlah Isi Kardus ({produk.satuan})
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setJumlahStok((prev) => Math.max(1, prev - 1))}
                  className="w-12 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xl flex items-center justify-center transition-colors active:scale-95"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  required
                  value={jumlahStok}
                  onChange={(e) => setJumlahStok(Math.max(1, Number(e.target.value) || 1))}
                  className="flex-1 py-3 px-4 rounded-xl border-2 border-slate-300 text-center font-bold text-xl text-slate-900 focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setJumlahStok((prev) => prev + 1)}
                  className="w-12 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xl flex items-center justify-center transition-colors active:scale-95"
                >
                  +
                </button>
              </div>

              {/* Quick Preset Chips */}
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[11px] text-slate-400">Pilihan cepat:</span>
                {[6, 12, 24, 48].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setJumlahStok(qty)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-xs font-semibold text-slate-600 transition-colors"
                  >
                    {qty}
                  </button>
                ))}
              </div>
            </div>

            {/* Tanggal Kardus Masuk (Fitur 18: Readonly) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Tanggal Kardus Masuk (Hari Ini)
              </label>
              <input
                type="date"
                readOnly
                value={tglMasuk}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-600 text-sm font-semibold cursor-not-allowed"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Otomatis tercatat hari ini sesuai aturan sistem
              </span>
            </div>

            {/* Tanggal Kedaluwarsa (Fitur 18: Validasi >= tgl_masuk) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Tanggal Kedaluwarsa Kardus (EXP DATE)
              </label>
              <input
                type="date"
                required
                min={tglMasuk}
                value={tglKadaluarsa}
                onChange={(e) => setTglKadaluarsa(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900 font-bold"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Harus sama atau setelah tanggal masuk ({tglMasuk})
              </span>
            </div>

            <div className="pt-4 flex gap-3">
              <button
                type="button"
                onClick={() => router.push('/scan')}
                className="flex-1 py-3 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs sm:text-sm hover:bg-slate-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 px-4 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 text-xs sm:text-sm flex items-center justify-center gap-2"
              >
                {submitting ? 'Menyimpan Batch...' : 'Simpan Batch Kardus 📦'}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* Modal Tambah Supplier Inline (Fitur 17) */}
      {showSupplierModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">
                Tambah Supplier Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowSupplierModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSupplier} className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Nama Supplier / Distributor
                </label>
                <input
                  type="text"
                  required
                  value={newSupplierName}
                  onChange={(e) => setNewSupplierName(e.target.value)}
                  placeholder="Contoh: UD Berkah Sembako"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                  Kontak (No Telp / WhatsApp)
                </label>
                <input
                  type="text"
                  value={newSupplierKontak}
                  onChange={(e) => setNewSupplierKontak(e.target.value)}
                  placeholder="Contoh: 081298765432"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowSupplierModal(false)}
                  className="flex-1 py-2 px-3 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingSupplier}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                >
                  {savingSupplier ? 'Menyimpan...' : 'Simpan Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
