'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ExportLaporanMenu from '@/components/ExportLaporanMenu';
import { exportRiwayatToExcel, exportRiwayatToPDF } from '@/lib/export-laporan';

interface RiwayatItem {
  id_tindakan: number;
  id_batch: number;
  jenis_tindakan: 'diskon' | 'retur' | 'dibuang';
  jumlah: number;
  stok_sisa: number;
  waktu_tindakan: string;
  catatan?: string;
  kode_batch: string;
  tgl_kadaluarsa: string;
  id_produk: number;
  nama_produk: string;
  satuan: string;
  nama_kategori: string;
}

interface MonthlySummary {
  total_tindakan: number;
  total_unit: number;
  total_diskon: number;
  total_retur: number;
  total_dibuang: number;
}

function RiwayatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeJenis = searchParams.get('jenis') || 'semua';

  const [riwayatList, setRiwayatList] = useState<RiwayatItem[]>([]);
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [namaToko, setNamaToko] = useState('Stockly');

  useEffect(() => {
    async function loadStoreName() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.user?.nama_toko) setNamaToko(data.user.nama_toko);
        }
      } catch {
        // abaikan
      }
    }
    loadStoreName();
  }, []);

  useEffect(() => {
    async function loadRiwayat() {
      setLoading(true);
      try {
        const q = activeJenis !== 'semua' ? `?jenis=${activeJenis}` : '';
        const res = await fetch(`/api/riwayat${q}`);
        if (res.ok) {
          const data = await res.json();
          setRiwayatList(data.data || []);
          setSummary(data.summaryBulanIni || null);
        }
      } catch (err) {
        console.error('Error loading riwayat:', err);
      } finally {
        setLoading(false);
      }
    }

    loadRiwayat();
  }, [activeJenis]);

  const handleFilterChange = (jenis: string) => {
    if (jenis === 'semua') {
      router.push('/riwayat');
    } else {
      router.push(`/riwayat?jenis=${jenis}`);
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

  const tabs = [
    { id: 'semua', label: 'Semua Tindakan' },
    { id: 'diskon', label: '🏷️ Diskon' },
    { id: 'retur', label: '🔄 Retur' },
    { id: 'dibuang', label: '🗑️ Dibuang' },
  ];

  const activeFilterLabel =
    tabs.find((t) => t.id === activeJenis)?.label.replace(/^[^\w]+\s*/, '') ||
    'Semua Tindakan';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Riwayat Tindakan Penyelamatan Stok
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Laporan seluruh aksi diskon, retur ke supplier, dan pemusnahan barang sembako.
            </p>
          </div>

          <div className="self-start md:self-auto">
            <ExportLaporanMenu
              disabled={loading || riwayatList.length === 0}
              onExportExcel={() =>
                exportRiwayatToExcel(riwayatList, activeFilterLabel, namaToko)
              }
              onExportPDF={() =>
                exportRiwayatToPDF(riwayatList, activeFilterLabel, namaToko)
              }
            />
          </div>
        </div>

        {/* Ringkasan Bulanan (Fitur 31) */}
        {loading ? (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 animate-pulse">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-2.5"
              >
                <div className="h-3 w-28 bg-slate-200 rounded" />
                <div className="h-8 w-14 bg-slate-200 rounded-lg" />
                <div className="h-3 w-24 bg-slate-100 rounded" />
              </div>
            ))}
          </section>
        ) : (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs transition-all hover:shadow-sm">
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total Tindakan Bulan Ini
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
                {summary?.total_tindakan ?? 0}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Sebanyak <strong>{summary?.total_unit ?? 0}</strong> unit ditindak
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-emerald-200 shadow-xs transition-all hover:shadow-sm">
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Diskon Diberikan
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1">
                {summary?.total_diskon ?? 0}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Potongan harga jual
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-blue-200 shadow-xs transition-all hover:shadow-sm">
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-700">
                Retur Supplier
              </div>
              <div className="text-2xl sm:text-3xl font-black text-blue-700 mt-1">
                {summary?.total_retur ?? 0}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Pengembalian ke distributor
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-red-200 shadow-xs transition-all hover:shadow-sm">
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-red-700">
                Dibuang / Dimusnahkan
              </div>
              <div className="text-2xl sm:text-3xl font-black text-red-700 mt-1">
                {summary?.total_dibuang ?? 0}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Barang rusak / kedaluwarsa
              </div>
            </div>
          </section>
        )}

        {/* Filter Bar (Fitur 32) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const active = activeJenis === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleFilterChange(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Table / Mobile Cards of Actions (Fitur 33) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-4 sm:p-6 space-y-3 animate-pulse">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="h-14 bg-slate-100 rounded-xl w-full" />
              ))}
            </div>
          ) : riwayatList.length === 0 ? (
            <div className="py-14 px-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 text-3xl flex items-center justify-center mx-auto mb-3">
                📜
              </div>
              <p className="text-sm sm:text-base font-bold text-slate-800">
                Belum ada riwayat tindakan pada kategori ini
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Tindakan penyelamatan stok (diskon, retur, atau dibuang) dapat dicatat langsung dari halaman detail masing-masing batch.
              </p>
              <div className="mt-4">
                <Link
                  href="/semua-batch"
                  className="inline-block px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs shadow-xs transition-colors"
                >
                  Lihat Daftar Batch →
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Card View (< md) */}
              <div className="md:hidden divide-y divide-slate-100">
                {riwayatList.map((item) => (
                  <div
                    key={item.id_tindakan}
                    className="p-4 space-y-2.5 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {item.kode_batch}
                          </span>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                              item.jenis_tindakan === 'diskon'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : item.jenis_tindakan === 'retur'
                                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                : 'bg-red-100 text-red-800 border border-red-300'
                            }`}
                          >
                            {item.jenis_tindakan}
                          </span>
                        </div>
                        <h3 className="font-extrabold text-sm text-slate-900">
                          {item.nama_produk}
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          {formatDateTime(item.waktu_tindakan)} • {item.nama_kategori}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-slate-900">
                          -{item.jumlah}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            {item.satuan}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Sisa: {item.stok_sisa} {item.satuan}
                        </div>
                      </div>
                    </div>

                    {item.catatan && (
                      <p className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                        {item.catatan}
                      </p>
                    )}

                    <div className="flex justify-end pt-1">
                      <Link
                        href={`/batch/${item.id_batch}`}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800"
                      >
                        Lihat Batch →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px]">
                      <th className="py-3 px-4">Waktu Tindakan</th>
                      <th className="py-3 px-4">Kode Batch</th>
                      <th className="py-3 px-4">Nama Produk</th>
                      <th className="py-3 px-4 text-center">Jenis Tindakan</th>
                      <th className="py-3 px-4 text-center">Jumlah</th>
                      <th className="py-3 px-4 text-center">Sisa Stok</th>
                      <th className="py-3 px-4">Catatan</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {riwayatList.map((item) => (
                      <tr
                        key={item.id_tindakan}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-medium text-slate-600 whitespace-nowrap">
                          {formatDateTime(item.waktu_tindakan)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                          {item.kode_batch}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-extrabold text-slate-900">
                            {item.nama_produk}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {item.nama_kategori}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full font-bold uppercase text-xs ${
                              item.jenis_tindakan === 'diskon'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : item.jenis_tindakan === 'retur'
                                ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                : 'bg-red-100 text-red-800 border border-red-300'
                            }`}
                          >
                            {item.jenis_tindakan}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold text-slate-900">
                          {item.jumlah}{' '}
                          <span className="text-slate-400 font-normal">
                            {item.satuan}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-semibold text-slate-600">
                          {item.stok_sisa}{' '}
                          <span className="text-slate-400 font-normal">
                            {item.satuan}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                          {item.catatan || (
                            <span className="text-slate-300 italic">-</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/batch/${item.id_batch}`}
                            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 underline"
                          >
                            Lihat Batch
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function RiwayatPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-sm text-slate-500">
          Memuat riwayat...
        </div>
      }
    >
      <RiwayatContent />
    </Suspense>
  );
}
