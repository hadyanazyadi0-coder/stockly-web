'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import StatusBadge from '@/components/StatusBadge';

interface TindakLanjutItem {
  id_tindakan: number;
  jenis_tindakan: 'diskon' | 'retur' | 'dibuang';
  jumlah: number;
  stok_sisa: number;
  waktu_tindakan: string;
  catatan?: string;
}

interface NotifikasiItem {
  id_notifikasi: number;
  jenis_pengingat: string;
  waktu_notifikasi: string;
  status_baca: boolean;
}

interface BatchDetail {
  id_batch: number;
  kode_batch: string;
  nama_produk: string;
  kode_barcode: string;
  satuan: string;
  nama_kategori: string;
  id_supplier?: number;
  nama_supplier?: string;
  kontak_supplier?: string;
  jumlah_stok: number;
  tgl_masuk: string;
  tgl_kadaluarsa: string;
  sisaHari: number;
  deskripsiWaktu: string;
  status: string;
  label: string;
  riwayat: TindakLanjutItem[];
  notifikasi: NotifikasiItem[];
}

export default function BatchDetailPage() {
  const router = useRouter();
  const params = useParams();
  const idBatch = Number(params?.id);

  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Form Tindak Lanjut states
  const [jenisTindakan, setJenisTindakan] = useState<'diskon' | 'retur' | 'dibuang'>('diskon');
  const [jumlahTindak, setJumlahTindak] = useState<number>(1);
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Ubah Batch (Fitur 29) states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editSupplierId, setEditSupplierId] = useState<string>('');
  const [editTglKadaluarsa, setEditTglKadaluarsa] = useState<string>('');
  const [editJumlahStok, setEditJumlahStok] = useState<number>(0);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');

  // Hapus Batch (Fitur 30) states
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Suppliers list for dropdown
  const [suppliersList, setSuppliersList] = useState<any[]>([]);

  const loadBatchDetail = useCallback(async () => {
    if (!idBatch) return;
    try {
      const res = await fetch(`/api/batch/${idBatch}`);
      if (res.ok) {
        const data = await res.json();
        if (data.batch) {
          setBatch(data.batch);
          // Set default jumlah tindak
          if (data.batch.jumlah_stok > 0) {
            setJumlahTindak(1);
          }
          // Prepopulate edit form values
          setEditSupplierId(data.batch.id_supplier ? String(data.batch.id_supplier) : '');
          setEditTglKadaluarsa(
            data.batch.tgl_kadaluarsa ? data.batch.tgl_kadaluarsa.slice(0, 10) : ''
          );
          setEditJumlahStok(data.batch.jumlah_stok);
        }
      }
    } catch (err) {
      console.error('Error loading batch detail:', err);
    } finally {
      setLoading(false);
    }
  }, [idBatch]);

  const loadSuppliers = useCallback(async () => {
    try {
      const res = await fetch('/api/supplier');
      const data = await res.json();
      if (res.ok && data.success && data.suppliers) {
        setSuppliersList(data.suppliers);
      }
    } catch (err) {
      console.error('Error loading suppliers:', err);
    }
  }, []);

  useEffect(() => {
    loadBatchDetail();
    loadSuppliers();
  }, [loadBatchDetail, loadSuppliers]);

  const handleOpenEditModal = () => {
    if (!batch) return;
    setEditError('');
    setEditSuccess('');
    setEditSupplierId(batch.id_supplier ? String(batch.id_supplier) : '');
    setEditTglKadaluarsa(batch.tgl_kadaluarsa ? batch.tgl_kadaluarsa.slice(0, 10) : '');
    setEditJumlahStok(batch.jumlah_stok);
    setIsEditModalOpen(true);
  };

  const handleSaveEditBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');
    setEditSuccess('');

    if (!batch) return;

    if (!editTglKadaluarsa) {
      setEditError('Tanggal kedaluwarsa wajib diisi.');
      return;
    }

    setEditSubmitting(true);

    try {
      const res = await fetch(`/api/batch/${idBatch}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_supplier: editSupplierId ? Number(editSupplierId) : null,
          tgl_kadaluarsa: editTglKadaluarsa,
          jumlah_stok: editJumlahStok,
        }),
      });

      const resData = await res.json();

      if (!res.ok || !resData.success) {
        setEditError(resData.pesan || 'Gagal memperbarui batch.');
        return;
      }

      setEditSuccess(resData.pesan || 'Data batch diperbarui');
      await loadBatchDetail();
      setTimeout(() => {
        setIsEditModalOpen(false);
        setEditSuccess('');
      }, 1200);
    } catch (err: any) {
      setEditError('Terjadi kesalahan jaringan.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteBatch = async () => {
    setDeleteError('');
    setDeleteSubmitting(true);

    try {
      const res = await fetch(`/api/batch/${idBatch}`, {
        method: 'DELETE',
      });

      const resData = await res.json();

      if (!res.ok || !resData.success) {
        setDeleteError(resData.pesan || 'Gagal menghapus batch.');
        return;
      }

      // Berhasil dihapus -> kembali ke /semua-batch
      router.push('/semua-batch');
    } catch (err: any) {
      setDeleteError('Terjadi kesalahan jaringan saat menghapus batch.');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const handleSubmitTindakLanjut = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!batch) return;

    if (jumlahTindak <= 0) {
      setErrorMsg('Jumlah tindakan minimal 1.');
      return;
    }

    if (jumlahTindak > batch.jumlah_stok) {
      setErrorMsg(`Jumlah tindakan tidak boleh melebihi stok yang tersedia (${batch.jumlah_stok}).`);
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(`/api/batch/${idBatch}/tindak-lanjut`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jenis_tindakan: jenisTindakan,
          jumlah: jumlahTindak,
          catatan: catatan.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMsg(data.pesan || 'Gagal mencatat tindak lanjut.');
        setSubmitting(false);
        return;
      }

      setSuccessMsg(data.pesan || 'Tindakan berhasil dicatat!');
      setCatatan('');
      await loadBatchDetail();
    } catch (err: any) {
      setErrorMsg('Terjadi masalah jaringan saat memproses tindakan.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatDateTime = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
          Memuat detail batch...
        </div>
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <p className="text-red-600 font-bold mb-3">Batch tidak ditemukan.</p>
          <Link
            href="/semua-batch"
            className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold"
          >
            ← Kembali ke Daftar Batch
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Link href="/beranda" className="hover:text-emerald-700">
              Beranda
            </Link>
            <span>/</span>
            <Link href="/semua-batch" className="hover:text-emerald-700">
              Semua Batch
            </Link>
            <span>/</span>
            <span className="font-mono font-bold text-slate-800">{batch.kode_batch}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenEditModal}
              className="px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <span>✏️</span>
              <span>Ubah Data</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDeleteError('');
                setIsDeleteModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <span>🗑️</span>
              <span>Hapus Batch</span>
            </button>

            <Link
              href="/semua-batch"
              className="text-xs font-bold text-slate-500 hover:text-slate-800 ml-2"
            >
              ← Kembali
            </Link>
          </div>
        </div>

        {/* Header Batch */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-mono text-xs font-black tracking-wider text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-300">
                {batch.kode_batch}
              </span>
              <StatusBadge status={batch.status} label={batch.label} size="md" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {batch.nama_produk}
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
              <span className="font-mono bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                {batch.kode_barcode}
              </span>
              <span>• Kategori: <strong>{batch.nama_kategori}</strong></span>
              {batch.nama_supplier && (
                <span>• Supplier: <strong>{batch.nama_supplier}</strong></span>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-right md:min-w-[180px]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Sisa Stok Batch
            </div>
            <div className="text-3xl font-black text-slate-900 mt-0.5">
              {batch.jumlah_stok}{' '}
              <span className="text-sm font-semibold text-slate-500">{batch.satuan}</span>
            </div>
            <div
              className={`text-xs font-bold mt-1 ${
                batch.sisaHari < 0
                  ? 'text-red-600'
                  : batch.sisaHari <= 7
                  ? 'text-orange-600'
                  : 'text-amber-700'
              }`}
            >
              {batch.deskripsiWaktu}
            </div>
          </div>
        </div>

        {/* Informasi Lengkap Batch */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-bold text-slate-400 uppercase">
              Tanggal Kardus Masuk
            </div>
            <div className="text-base font-extrabold text-slate-800 mt-1">
              {formatDate(batch.tgl_masuk)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Tercatat saat scan</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-bold text-slate-400 uppercase">
              Tanggal Kedaluwarsa (EXP)
            </div>
            <div className="text-base font-extrabold text-slate-800 mt-1">
              {formatDate(batch.tgl_kadaluarsa)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Jatuh tempo kardus</div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-bold text-slate-400 uppercase">
              Supplier & Kontak
            </div>
            <div className="text-base font-extrabold text-slate-800 mt-1">
              {batch.nama_supplier || '-'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {batch.kontak_supplier || 'Tidak ada kontak tercatat'}
            </div>
          </div>
        </div>

        {/* Form Tindak Lanjut (Fitur 28) */}
        {batch.jumlah_stok > 0 ? (
          <div className="bg-white rounded-2xl border-2 border-emerald-500/30 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xl">⚡</span>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Form Tindak Lanjut Batch
              </h2>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Catat tindakan pencegahan kerugian sembako. Stok batch akan otomatis terpotong dalam transaksi database aman.
            </p>

            {successMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-center gap-2">
                <span>✓</span>
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmitTindakLanjut} className="space-y-4">
              {/* Pilihan Tindakan: Diskon, Retur, Dibuang */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                  Pilih Tindakan yang Dilakukan
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setJenisTindakan('diskon')}
                    className={`p-3 rounded-xl border-2 text-left transition-all ${
                      jenisTindakan === 'diskon'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-lg mb-1">🏷️</div>
                    <div className="font-extrabold text-sm">Diskon</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Beri potongan harga jual
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setJenisTindakan('retur')}
                    className={`p-3 rounded-xl border-2 text-left transition-all ${
                      jenisTindakan === 'retur'
                        ? 'border-blue-600 bg-blue-50 text-blue-900 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-lg mb-1">🔄</div>
                    <div className="font-extrabold text-sm">Retur</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Kembalikan ke supplier
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setJenisTindakan('dibuang')}
                    className={`p-3 rounded-xl border-2 text-left transition-all ${
                      jenisTindakan === 'dibuang'
                        ? 'border-red-600 bg-red-50 text-red-900 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-lg mb-1">🗑️</div>
                    <div className="font-extrabold text-sm">Dibuang</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Musnahkan barang rusak
                    </div>
                  </button>
                </div>
              </div>

              {/* Jumlah Yang Ditindak */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Jumlah yang Ditindak ({batch.satuan})
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setJumlahTindak((prev) => Math.max(1, prev - 1))}
                    className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center text-lg"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={batch.jumlah_stok}
                    value={jumlahTindak}
                    onChange={(e) =>
                      setJumlahTindak(
                        Math.min(batch.jumlah_stok, Math.max(1, Number(e.target.value) || 1))
                      )
                    }
                    className="w-24 text-center py-2 px-3 rounded-xl border border-slate-300 font-extrabold text-slate-900 text-base"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setJumlahTindak((prev) => Math.min(batch.jumlah_stok, prev + 1))
                    }
                    className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center text-lg"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => setJumlahTindak(batch.jumlah_stok)}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    Semua ({batch.jumlah_stok} {batch.satuan})
                  </button>
                </div>
              </div>

              {/* Catatan Tindakan */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Catatan Tindakan (Opsional)
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: Diskon 20% ditaruh rak depan / Retur via salesman Bu Dewi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs sm:text-sm text-slate-900"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-white bg-slate-900 hover:bg-black active:scale-[0.99] transition-all shadow-md text-xs sm:text-sm disabled:opacity-50"
                >
                  {submitting
                    ? 'Memproses Transaksi...'
                    : `Simpan Tindak Lanjut (${jenisTindakan.toUpperCase()})`}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-slate-100 border border-slate-200 text-center text-slate-600 text-sm">
            <span className="font-bold">Stok Batch Ini Telah Habis.</span>
            <p className="text-xs text-slate-500 mt-1">
              Semua isi kardus batch ini telah selesai ditindaklanjuti atau terjual.
            </p>
          </div>
        )}

        {/* Riwayat Tindakan Pada Batch Ini */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900 mb-3 flex items-center gap-2">
            <span>📜</span>
            <span>Riwayat Tindakan Pada Batch Ini</span>
          </h2>

          {batch.riwayat.length === 0 ? (
            <div className="py-6 text-center text-slate-400 text-xs">
              Belum pernah ada tindakan tindak lanjut yang dicatat untuk batch ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                    <th className="py-2.5 px-3">Waktu</th>
                    <th className="py-2.5 px-3">Tindakan</th>
                    <th className="py-2.5 px-3">Jumlah</th>
                    <th className="py-2.5 px-3">Sisa Stok</th>
                    <th className="py-2.5 px-3">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {batch.riwayat.map((t) => (
                    <tr key={t.id_tindakan} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 text-slate-500 font-medium">
                        {formatDateTime(t.waktu_tindakan)}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                            t.jenis_tindakan === 'diskon'
                              ? 'bg-emerald-100 text-emerald-800'
                              : t.jenis_tindakan === 'retur'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {t.jenis_tindakan}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-800">
                        {t.jumlah} {batch.satuan}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-600">
                        {t.stok_sisa} {batch.satuan}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {t.catatan || <span className="text-slate-300 italic">-</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal Ubah Data Batch (Fitur 29) */}
        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">✏️</span>
                  <h3 className="font-extrabold text-base text-slate-900">
                    Ubah Data Batch ({batch.kode_batch})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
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

              <form onSubmit={handleSaveEditBatch} className="space-y-4 text-xs">
                {/* Produk (Informasi Read-Only) */}
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Produk
                  </label>
                  <input
                    type="text"
                    disabled
                    value={`${batch.nama_produk} (${batch.kode_barcode})`}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 font-medium cursor-not-allowed"
                  />
                </div>

                {/* Supplier Dropdown */}
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Supplier Pengirim
                  </label>
                  <select
                    value={editSupplierId}
                    onChange={(e) => setEditSupplierId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800"
                  >
                    <option value="">-- Tanpa Supplier / Tidak Diketahui --</option>
                    {suppliersList.map((s) => (
                      <option key={s.id_supplier} value={s.id_supplier}>
                        {s.nama_supplier} {s.kontak ? `(${s.kontak})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tanggal Kedaluwarsa */}
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Tanggal Kedaluwarsa (EXP) *
                  </label>
                  <input
                    type="date"
                    required
                    min={batch.tgl_masuk ? batch.tgl_masuk.slice(0, 10) : undefined}
                    value={editTglKadaluarsa}
                    onChange={(e) => setEditTglKadaluarsa(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 font-medium"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Minimal sama dengan tanggal masuk ({formatDate(batch.tgl_masuk)}).
                  </p>
                </div>

                {/* Jumlah Stok (Kondisional: hanya bisa diubah jika belum ada tindakan) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold uppercase tracking-wider text-slate-700">
                      Jumlah Stok ({batch.satuan}) *
                    </label>
                    {batch.riwayat.length > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">
                        Terkunci (Ada Tindakan)
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    min={0}
                    disabled={batch.riwayat.length > 0}
                    value={editJumlahStok}
                    onChange={(e) => setEditJumlahStok(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-xl border font-bold text-slate-900 ${
                      batch.riwayat.length > 0
                        ? 'bg-slate-100 border-slate-200 cursor-not-allowed text-slate-500'
                        : 'border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500'
                    }`}
                  />
                  {batch.riwayat.length > 0 ? (
                    <p className="text-[10px] text-amber-700 mt-1">
                      ⚠️ Sesuai aturan spesifikasi (Fitur 29), jumlah stok tidak dapat diubah karena batch sudah memiliki riwayat tindakan diskon/retur/dibuang.
                    </p>
                  ) : (
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Jumlah stok saat ini dapat dikoreksi bila salah catat saat input kardus.
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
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

        {/* Modal Hapus Batch (Fitur 30 - Aturan FK RESTRICT) */}
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-2xl mx-auto">
                🗑️
              </div>

              <div className="text-center">
                <h3 className="text-base font-extrabold text-slate-900">
                  Konfirmasi Hapus Batch
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Batch <span className="font-mono font-bold text-slate-800 bg-slate-100 px-1 py-0.5 rounded">{batch.kode_batch}</span> ({batch.nama_produk})
                </p>
              </div>

              {deleteError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  ⚠️ {deleteError}
                </div>
              )}

              {batch.riwayat.length > 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <span>🛑</span>
                    <span>Penghapusan Ditolak (Aturan FK RESTRICT)</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Batch ini sudah memiliki <strong>{batch.riwayat.length} riwayat tindakan</strong> (diskon, retur, atau pembuangan). Sesuai aturan basis data, batch yang memiliki riwayat tindakan tidak boleh dihapus agar integritas laporan riwayat tetap terjaga.
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                  <p>
                    Apakah Anda yakin ingin menghapus data batch ini? Seluruh data stok dan pengingat terkait batch ini akan dihapus permanen.
                  </p>
                  <p className="text-[11px] text-red-600 font-semibold">
                    *Tindakan ini tidak dapat dibatalkan.
                  </p>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
                >
                  Tutup
                </button>
                {batch.riwayat.length === 0 && (
                  <button
                    type="button"
                    disabled={deleteSubmitting}
                    onClick={handleDeleteBatch}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-sm disabled:opacity-50"
                  >
                    {deleteSubmitting ? 'Menghapus...' : 'Ya, Hapus Batch'}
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
