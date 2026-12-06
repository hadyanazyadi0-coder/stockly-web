'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';

interface SupplierItem {
  id_supplier: number;
  nama_supplier: string;
  kontak?: string;
  jumlah_batch: number;
}

export default function SupplierPage() {
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Tambah modal state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addNama, setAddNama] = useState('');
  const [addKontak, setAddKontak] = useState('');
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState('');

  // Ubah modal state
  const [editingSupplier, setEditingSupplier] = useState<SupplierItem | null>(null);
  const [editNama, setEditNama] = useState('');
  const [editKontak, setEditKontak] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');

  // Hapus modal state
  const [deletingSupplier, setDeletingSupplier] = useState<SupplierItem | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadSuppliers = async () => {
    try {
      const res = await fetch('/api/supplier');
      const data = await res.json();
      if (res.ok && data.success) {
        setSuppliers(data.suppliers || []);
      }
    } catch (err) {
      console.error('Error loading suppliers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    setAddSubmitting(true);

    try {
      const res = await fetch('/api/supplier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama_supplier: addNama, kontak: addKontak }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setAddError(data.pesan || 'Gagal menambah supplier.');
        return;
      }

      setNotification({ type: 'success', text: data.pesan || 'Supplier berhasil ditambahkan!' });
      setIsAddOpen(false);
      setAddNama('');
      setAddKontak('');
      await loadSuppliers();
    } catch (err: any) {
      setAddError('Terjadi kesalahan jaringan.');
    } finally {
      setAddSubmitting(false);
    }
  };

  const handleOpenEdit = (s: SupplierItem) => {
    setEditingSupplier(s);
    setEditNama(s.nama_supplier);
    setEditKontak(s.kontak || '');
    setEditError('');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupplier) return;

    setEditError('');
    setEditSubmitting(true);

    try {
      const res = await fetch('/api/supplier', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_supplier: editingSupplier.id_supplier,
          nama_supplier: editNama,
          kontak: editKontak,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setEditError(data.pesan || 'Gagal memperbarui supplier.');
        return;
      }

      setNotification({ type: 'success', text: data.pesan || 'Data supplier diperbarui' });
      setEditingSupplier(null);
      await loadSuppliers();
    } catch (err: any) {
      setEditError('Terjadi kesalahan jaringan.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteSubmit = async () => {
    if (!deletingSupplier) return;

    setDeleteError('');
    setDeleteSubmitting(true);

    try {
      const res = await fetch(`/api/supplier?id=${deletingSupplier.id_supplier}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setDeleteError(data.pesan || 'Gagal menghapus supplier.');
        return;
      }

      setNotification({ type: 'success', text: 'Supplier berhasil dihapus' });
      setDeletingSupplier(null);
      await loadSuppliers();
    } catch (err: any) {
      setDeleteError('Terjadi kesalahan jaringan saat menghapus supplier.');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const filteredSuppliers = suppliers.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.nama_supplier.toLowerCase().includes(q) ||
      (s.kontak && s.kontak.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Link href="/beranda" className="hover:text-emerald-700">
            Beranda
          </Link>
          <span>/</span>
          <span className="font-bold text-slate-800">Daftar Supplier</span>
        </div>

        {/* Header Halaman */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-2xl shadow-inner">
              🚚
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Daftar Supplier Mitra Toko
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Kelola data distributor dan kontak supplier untuk retur barang (Fitur 36).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setAddError('');
              setAddNama('');
              setAddKontak('');
              setIsAddOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors self-start sm:self-auto"
          >
            <span>+ Tambah Supplier Baru</span>
          </button>
        </div>

        {/* Feedback Alert */}
        {notification && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center justify-between">
            <span>✓ {notification.text}</span>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="text-emerald-600 hover:text-emerald-800"
            >
              ✕
            </button>
          </div>
        )}

        {/* Pencarian */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex items-center gap-3">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
              🔍
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama supplier atau nomor kontak..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs sm:text-sm text-slate-800"
            />
          </div>
          <span className="text-xs font-bold text-slate-500 whitespace-nowrap hidden sm:block">
            {filteredSuppliers.length} Supplier
          </span>
        </div>

        {/* Tabel Supplier */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              Memuat data supplier...
            </div>
          ) : filteredSuppliers.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-xs space-y-2">
              <span className="text-3xl block">🚚</span>
              <p className="font-bold">Belum ada supplier yang sesuai.</p>
              <button
                type="button"
                onClick={() => setIsAddOpen(true)}
                className="inline-block mt-2 text-blue-600 font-bold hover:underline"
              >
                + Tambah supplier pertama
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                    <th className="py-3 px-4">Nama Supplier</th>
                    <th className="py-3 px-4">Kontak (Telepon / Email)</th>
                    <th className="py-3 px-4 text-center">Batch Terkait</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSuppliers.map((s) => (
                    <tr key={s.id_supplier} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {s.nama_supplier}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {s.kontak ? (
                          <span className="font-mono">{s.kontak}</span>
                        ) : (
                          <span className="text-slate-300 italic">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`font-mono font-bold px-2 py-0.5 rounded-full text-[11px] ${
                            s.jumlah_batch > 0
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {s.jumlah_batch} batch
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(s)}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-[11px] transition-colors"
                          >
                            ✏️ Ubah
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setDeletingSupplier(s);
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

        {/* Modal Tambah Supplier */}
        {isAddOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-base text-slate-900">
                  + Tambah Supplier Baru
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-sm"
                >
                  ✕
                </button>
              </div>

              {addError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  ⚠️ {addError}
                </div>
              )}

              <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Nama Supplier *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={addNama}
                    onChange={(e) => setAddNama(e.target.value)}
                    placeholder="Contoh: PT Sumber Rejeki / UD Sembako Jaya"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Kontak Supplier (Opsional, maks 50 karakter)
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    value={addKontak}
                    onChange={(e) => setAddKontak(e.target.value)}
                    placeholder="Nomor Telepon / WhatsApp / Email Sales"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={addSubmitting}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm disabled:opacity-50"
                  >
                    {addSubmitting ? 'Menyimpan...' : 'Tambah Supplier'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Ubah Supplier (Fitur 36) */}
        {editingSupplier && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">✏️</span>
                  <h3 className="font-extrabold text-base text-slate-900">
                    Ubah Data Supplier
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingSupplier(null)}
                  className="text-slate-400 hover:text-slate-600 text-sm"
                >
                  ✕
                </button>
              </div>

              {editError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  ⚠️ {editError}
                </div>
              )}

              <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Nama Supplier *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={editNama}
                    onChange={(e) => setEditNama(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Kontak Supplier (Opsional, maks 50 karakter)
                  </label>
                  <input
                    type="text"
                    maxLength={50}
                    value={editKontak}
                    onChange={(e) => setEditKontak(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSupplier(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm disabled:opacity-50"
                  >
                    {editSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Hapus Supplier (Fitur 36 - Menampilkan Jumlah Batch & ON DELETE SET NULL) */}
        {deletingSupplier && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-2xl mx-auto">
                🗑️
              </div>

              <div className="text-center">
                <h3 className="text-base font-extrabold text-slate-900">
                  Konfirmasi Hapus Supplier
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Supplier: <span className="font-bold text-slate-800">{deletingSupplier.nama_supplier}</span>
                </p>
              </div>

              {deleteError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  ⚠️ {deleteError}
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                {deletingSupplier.jumlah_batch > 0 ? (
                  <p className="text-slate-800 font-medium">
                    Supplier ini tercatat pada <strong>{deletingSupplier.jumlah_batch} batch kardus</strong> di toko Anda. Sesuai aturan skema database (<code>ON DELETE SET NULL</code>), jika supplier dihapus, batch tersebut akan berubah statusnya menjadi <strong>tanpa supplier</strong> tanpa menghapus data batch stok.
                  </p>
                ) : (
                  <p>
                    Supplier ini belum memiliki batch kardus yang terhubung. Supplier akan dihapus secara permanen.
                  </p>
                )}
                <p className="text-[11px] text-red-600 font-semibold">
                  *Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeletingSupplier(null)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={deleteSubmitting}
                  onClick={handleDeleteSubmit}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm disabled:opacity-50"
                >
                  {deleteSubmitting ? 'Menghapus...' : 'Ya, Hapus Supplier'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
