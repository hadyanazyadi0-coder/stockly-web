'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import StatusBadge from '@/components/StatusBadge';
import ExportLaporanMenu from '@/components/ExportLaporanMenu';
import { exportBatchToExcel, exportBatchToPDF } from '@/lib/export-laporan';

interface BatchRow {
  id_batch: number;
  kode_batch: string;
  nama_produk: string;
  kode_barcode: string;
  nama_kategori: string;
  nama_supplier?: string;
  jumlah_stok: number;
  satuan: string;
  tgl_masuk: string;
  tgl_kadaluarsa: string;
  sisaHari: number;
  deskripsiWaktu: string;
  status: string;
  label: string;
}

interface PaginationInfo {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

function SemuaBatchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentStatus = searchParams.get('status') || 'semua';
  const currentPage = Math.max(1, Number(searchParams.get('page')) || 1);
  const currentQuery = searchParams.get('q') || '';

  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(currentQuery);
  const [namaToko, setNamaToko] = useState('Stockly');

  useEffect(() => {
    setSearchInput(currentQuery);
  }, [currentQuery]);

  useEffect(() => {
    async function loadStoreName() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.user?.nama_toko) setNamaToko(data.user.nama_toko);
        }
      } catch {
        // abaikan jika gagal ambil nama toko
      }
    }
    loadStoreName();
  }, []);

  useEffect(() => {
    async function fetchBatches() {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams();
        queryParams.set('mode', 'all');
        if (currentStatus && currentStatus !== 'semua') {
          queryParams.set('status', currentStatus);
        }
        if (currentQuery) {
          queryParams.set('q', currentQuery);
        }
        queryParams.set('page', String(currentPage));

        const res = await fetch(`/api/batch?${queryParams.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setBatches(data.batches || []);
          setPagination(data.pagination || null);
        }
      } catch (err) {
        console.error('Error fetching batches:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchBatches();
  }, [currentStatus, currentPage, currentQuery]);

  const fetchAllBatchesForExport = async (): Promise<BatchRow[]> => {
    const queryParams = new URLSearchParams();
    queryParams.set('mode', 'all');
    queryParams.set('export', 'true');
    if (currentStatus && currentStatus !== 'semua') {
      queryParams.set('status', currentStatus);
    }
    if (currentQuery) {
      queryParams.set('q', currentQuery);
    }
    const res = await fetch(`/api/batch?${queryParams.toString()}`);
    if (!res.ok) return batches;
    const data = await res.json();
    return data.batches || batches;
  };

  const handleStatusChange = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status === 'semua') {
      params.delete('status');
    } else {
      params.set('status', status);
    }
    params.set('page', '1');
    router.push(`/semua-batch?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (searchInput.trim()) {
      params.set('q', searchInput.trim());
    } else {
      params.delete('q');
    }
    params.set('page', '1');
    router.push(`/semua-batch?${params.toString()}`);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(newPage));
    router.push(`/semua-batch?${params.toString()}`);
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

  const tabs = [
    { id: 'semua', label: 'Semua Batch' },
    { id: 'kadaluarsa', label: 'Kedaluwarsa' },
    { id: 'mendesak', label: 'Mendesak' },
    { id: 'waspada', label: 'Waspada' },
    { id: 'aman', label: 'Aman' },
    { id: 'habis', label: 'Stok Habis' },
  ];

  const activeFilterLabel =
    tabs.find((t) => t.id === currentStatus)?.label || 'Semua Batch';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Daftar Semua Batch Stok
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Pantau seluruh riwayat batch barang masuk, terurut berdasarkan tingkat urgensi kedaluwarsa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ExportLaporanMenu
              disabled={loading || batches.length === 0}
              onExportExcel={async () => {
                const allRows = await fetchAllBatchesForExport();
                exportBatchToExcel(allRows, activeFilterLabel, namaToko);
              }}
              onExportPDF={async () => {
                const allRows = await fetchAllBatchesForExport();
                exportBatchToPDF(allRows, activeFilterLabel, namaToko);
              }}
            />

            <Link
              href="/scan"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] transition-all shadow-sm text-xs sm:text-sm"
            >
              <span>+ Scan Batch Masuk</span>
            </Link>
          </div>
        </div>

        {/* Filter Bar & Search */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3.5">
          {/* Status Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {tabs.map((tab) => {
              const active = currentStatus === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleStatusChange(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                🔍
              </span>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari nama produk, barcode EAN-13, atau kode batch (BCH-...)"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs sm:text-sm text-slate-900"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors"
              >
                Cari
              </button>
              {currentQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    const params = new URLSearchParams(searchParams.toString());
                    params.delete('q');
                    router.push(`/semua-batch?${params.toString()}`);
                  }}
                  className="px-3.5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-xs sm:text-sm rounded-xl transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Table / Mobile Cards View */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-4 sm:p-6 space-y-3 animate-pulse">
              {[1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="h-14 bg-slate-100 rounded-xl w-full"
                />
              ))}
            </div>
          ) : batches.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 text-3xl flex items-center justify-center mx-auto mb-3">
                📦
              </div>
              <p className="text-sm sm:text-base font-bold text-slate-800">
                Tidak ada data batch yang ditemukan
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                {currentQuery
                  ? `Tidak ada hasil yang cocok untuk pencarian "${currentQuery}".`
                  : 'Belum ada batch pada kategori status ini. Mulai pindai kardus barang masuk untuk menambahkan stok.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {currentStatus !== 'semua' || currentQuery ? (
                  <button
                    type="button"
                    onClick={() => router.push('/semua-batch')}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs"
                  >
                    Tampilkan Semua Batch
                  </button>
                ) : null}
                <Link
                  href="/scan"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
                >
                  + Scan Kardus Masuk
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) */}
              <div className="md:hidden divide-y divide-slate-100">
                {batches.map((batch) => (
                  <div key={batch.id_batch} className="p-4 space-y-3 hover:bg-slate-50/70 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {batch.kode_batch}
                          </span>
                          <StatusBadge status={batch.status} label={batch.label} size="sm" />
                        </div>
                        <h3 className="font-extrabold text-sm text-slate-900">
                          {batch.nama_produk}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {batch.nama_kategori}
                          {batch.nama_supplier ? ` • ${batch.nama_supplier}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-slate-900">
                          {batch.jumlah_stok}{' '}
                          <span className="text-xs font-medium text-slate-500">
                            {batch.satuan}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                      <div>
                        <span className="text-slate-400">EXP: </span>
                        <span className="font-semibold text-slate-700">
                          {formatDate(batch.tgl_kadaluarsa)}
                        </span>
                        <span
                          className={`ml-2 font-bold ${
                            batch.sisaHari < 0
                              ? 'text-red-600'
                              : batch.sisaHari <= 7
                              ? 'text-orange-600'
                              : batch.sisaHari <= 30
                              ? 'text-amber-700'
                              : 'text-slate-500'
                          }`}
                        >
                          ({batch.deskripsiWaktu})
                        </span>
                      </div>

                      <Link
                        href={`/batch/${batch.id_batch}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors shrink-0"
                      >
                        Detail →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4">Kode Batch</th>
                      <th className="py-3 px-4">Nama Produk</th>
                      <th className="py-3 px-4">Supplier</th>
                      <th className="py-3 px-4 text-center">Stok</th>
                      <th className="py-3 px-4">Kedaluwarsa</th>
                      <th className="py-3 px-4">Sisa Hari</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batches.map((batch) => (
                      <tr
                        key={batch.id_batch}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                          {batch.kode_batch}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-extrabold text-slate-900">
                            {batch.nama_produk}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="bg-slate-100 px-1.5 py-0.2 rounded font-mono text-slate-600">
                              {batch.kode_barcode}
                            </span>
                            <span>• {batch.nama_kategori}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {batch.nama_supplier || (
                            <span className="text-slate-400 italic">-</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="font-bold text-slate-900">
                            {batch.jumlah_stok}
                          </span>{' '}
                          <span className="text-slate-500 text-xs">{batch.satuan}</span>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-800">
                          {formatDate(batch.tgl_kadaluarsa)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`font-semibold ${
                              batch.sisaHari < 0
                                ? 'text-red-600 font-bold'
                                : batch.sisaHari <= 7
                                ? 'text-orange-600 font-bold'
                                : batch.sisaHari <= 30
                                ? 'text-amber-700 font-bold'
                                : 'text-slate-600'
                            }`}
                          >
                            {batch.deskripsiWaktu}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <StatusBadge
                            status={batch.status}
                            label={batch.label}
                            size="sm"
                          />
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/batch/${batch.id_batch}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                          >
                            <span>Detail</span>
                            <span>→</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Pagination Controls (Fitur 10: 20 per halaman) */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-t border-slate-200 bg-slate-50 text-xs">
              <div className="text-slate-500 text-center sm:text-left">
                Menampilkan{' '}
                <strong className="text-slate-800">
                  {(pagination.currentPage - 1) * pagination.limit + 1}
                </strong>{' '}
                -{' '}
                <strong className="text-slate-800">
                  {Math.min(
                    pagination.currentPage * pagination.limit,
                    pagination.totalItems
                  )}
                </strong>{' '}
                dari <strong className="text-slate-800">{pagination.totalItems}</strong>{' '}
                batch
              </div>

              <div className="flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={pagination.currentPage <= 1}
                  onClick={() => handlePageChange(pagination.currentPage - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ← Sebelumnya
                </button>
                <span className="px-2 font-bold text-slate-800">
                  {pagination.currentPage} / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={pagination.currentPage >= pagination.totalPages}
                  onClick={() => handlePageChange(pagination.currentPage + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Berikutnya →
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function SemuaBatchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-sm text-slate-500">
          Memuat data batch...
        </div>
      }
    >
      <SemuaBatchContent />
    </Suspense>
  );
}
