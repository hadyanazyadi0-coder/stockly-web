'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import StatusBadge from '@/components/StatusBadge';
import AnalyticsCharts, {
  MonthlyTrendPoint,
  StatusSummaryChartData,
} from '@/components/AnalyticsCharts';

interface BatchItem {
  id_batch: number;
  kode_batch: string;
  nama_produk: string;
  kode_barcode: string;
  nama_kategori: string;
  jumlah_stok: number;
  satuan: string;
  tgl_kadaluarsa: string;
  sisaHari: number;
  deskripsiWaktu: string;
  status: string;
  label: string;
  nama_supplier?: string;
}

export default function BerandaPage() {
  const [summary, setSummary] = useState<StatusSummaryChartData | null>(null);
  const [urgentBatches, setUrgentBatches] = useState<BatchItem[]>([]);
  const [trendBulanan, setTrendBulanan] = useState<MonthlyTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ nama_pengguna: string; nama_toko: string } | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [userRes, summaryRes, urgentRes, riwayatRes] = await Promise.all([
          fetch('/api/auth/me'),
          fetch('/api/batch?mode=summary'),
          fetch('/api/batch?mode=urgent_top3'),
          fetch('/api/riwayat'),
        ]);

        if (userRes.ok) {
          const ud = await userRes.json();
          if (ud.user) setUser(ud.user);
        }

        if (summaryRes.ok) {
          const sd = await summaryRes.json();
          if (sd.summary) setSummary(sd.summary);
        }

        if (urgentRes.ok) {
          const ud = await urgentRes.json();
          if (ud.batches) setUrgentBatches(ud.batches);
        }

        if (riwayatRes.ok) {
          const rd = await riwayatRes.json();
          if (rd.trendBulanan) setTrendBulanan(rd.trendBulanan);
        }
      } catch (err) {
        console.error('Error loading beranda data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const todayStr = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
        {/* Header Sapaan & Quick Action (Fitur 6 & 9) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs transition-all">
          <div>
            <div className="text-[11px] sm:text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1">
              {todayStr}
            </div>
            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Halo, {user?.nama_pengguna || 'Pengelola'}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Dashboard pemantauan kedaluwarsa untuk{' '}
              <span className="font-semibold text-slate-700">
                {user?.nama_toko || 'Toko Anda'}
              </span>
              .
            </p>
          </div>

          <div className="flex flex-col xs:flex-row sm:flex-row items-stretch sm:items-center gap-2.5">
            <Link
              href="/scan"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-md shadow-emerald-600/20 active:scale-[0.98] transition-all text-sm"
            >
              <span className="text-base">📦</span>
              <span>Scan Barang Masuk</span>
            </Link>
          </div>
        </div>

        {/* Ringkasan Batch Perlu Perhatian (Fitur 7) */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-800 flex items-center gap-2">
              <span>⚠️</span>
              <span>Ringkasan Batch Perlu Perhatian</span>
            </h2>
            <Link
              href="/semua-batch"
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors"
            >
              Lihat Semua →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 animate-pulse space-y-3"
                >
                  <div className="flex justify-between items-center">
                    <div className="h-3.5 w-20 bg-slate-200 rounded" />
                    <div className="w-7 h-7 rounded-full bg-slate-100" />
                  </div>
                  <div className="h-9 w-14 bg-slate-200 rounded-lg" />
                  <div className="h-3 w-28 bg-slate-100 rounded" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {/* Kartu Expired */}
              <Link
                href="/semua-batch?status=kadaluarsa"
                className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-red-200 hover:border-red-400 hover:-translate-y-0.5 hover:shadow-md transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] sm:text-xs font-bold text-red-600 uppercase tracking-wider">
                    Kedaluwarsa
                  </span>
                  <span className="w-7 h-7 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-black group-hover:scale-110 transition-transform">
                    !
                  </span>
                </div>
                <div className="text-2xl sm:text-4xl font-black text-red-700">
                  {summary?.totalExpired ?? 0}
                </div>
                <div className="text-[11px] sm:text-xs text-slate-500 mt-1 font-medium">
                  Batch lewat tempo
                </div>
              </Link>

              {/* Kartu Mendesak */}
              <Link
                href="/semua-batch?status=mendesak"
                className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-orange-200 hover:border-orange-400 hover:-translate-y-0.5 hover:shadow-md transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] sm:text-xs font-bold text-orange-600 uppercase tracking-wider">
                    Mendesak (≤H-{summary?.ambangMendesak ?? 7})
                  </span>
                  <span className="w-7 h-7 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-xs font-black group-hover:scale-110 transition-transform">
                    ⏳
                  </span>
                </div>
                <div className="text-2xl sm:text-4xl font-black text-orange-600">
                  {summary?.totalMendesak ?? 0}
                </div>
                <div className="text-[11px] sm:text-xs text-slate-500 mt-1 font-medium">
                  Harus segera ditindak
                </div>
              </Link>

              {/* Kartu Waspada */}
              <Link
                href="/semua-batch?status=waspada"
                className="p-4 sm:p-5 rounded-2xl bg-white border-2 border-amber-200 hover:border-amber-400 hover:-translate-y-0.5 hover:shadow-md transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] sm:text-xs font-bold text-amber-700 uppercase tracking-wider">
                    Waspada (≤H-{summary?.ambangWaspada ?? 30})
                  </span>
                  <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-black group-hover:scale-110 transition-transform">
                    🔔
                  </span>
                </div>
                <div className="text-2xl sm:text-4xl font-black text-amber-700">
                  {summary?.totalWaspada ?? 0}
                </div>
                <div className="text-[11px] sm:text-xs text-slate-500 mt-1 font-medium">
                  Mulai perhatikan stok
                </div>
              </Link>

              {/* Kartu Aman */}
              <Link
                href="/semua-batch?status=aman"
                className="p-4 sm:p-5 rounded-2xl bg-white border border-emerald-200 hover:border-emerald-400 hover:-translate-y-0.5 hover:shadow-md transition-all group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] sm:text-xs font-bold text-emerald-700 uppercase tracking-wider">
                    Stok Aman
                  </span>
                  <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-black group-hover:scale-110 transition-transform">
                    ✓
                  </span>
                </div>
                <div className="text-2xl sm:text-4xl font-black text-emerald-700">
                  {summary?.totalAman ?? 0}
                </div>
                <div className="text-[11px] sm:text-xs text-slate-500 mt-1 font-medium">
                  Kedaluwarsa masih lama
                </div>
              </Link>
            </div>
          )}
        </section>

        {/* Grafik Analitik Stok & Tren Tindakan Bulanan */}
        <AnalyticsCharts
          summary={summary}
          trendBulanan={trendBulanan}
          loading={loading}
        />

        {/* 3 Batch Teratas Paling Mendesak (Fitur 8) */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <span>🔥</span>
                <span>3 Batch Paling Mendesak Perlu Tindakan</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Batch yang paling mendekati atau telah melewati tanggal kedaluwarsa
              </p>
            </div>
            <Link
              href="/semua-batch"
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hidden sm:block"
            >
              Lihat Selengkapnya →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 p-4 space-y-3 animate-pulse"
                >
                  <div className="flex justify-between">
                    <div className="h-5 w-20 bg-slate-200 rounded" />
                    <div className="h-5 w-16 bg-slate-100 rounded-full" />
                  </div>
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-3 w-1/2 bg-slate-100 rounded" />
                  <div className="h-16 bg-slate-100 rounded-lg" />
                  <div className="h-9 bg-slate-200 rounded-lg" />
                </div>
              ))}
            </div>
          ) : urgentBatches.length === 0 ? (
            <div className="py-10 px-4 text-center bg-emerald-50/50 rounded-2xl border border-dashed border-emerald-200">
              <span className="text-4xl block mb-2">🎉</span>
              <p className="text-sm font-bold text-slate-800">
                Semua stok Anda saat ini aman!
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Tidak ada batch yang membutuhkan tindakan darurat saat ini. Anda bisa memindai barang baru atau meninjau seluruh stok.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link
                  href="/scan"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  + Scan Barang Masuk
                </Link>
                <Link
                  href="/semua-batch"
                  className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
                >
                  Lihat Semua Batch
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {urgentBatches.map((batch) => (
                <div
                  key={batch.id_batch}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 hover:border-slate-300 hover:bg-white hover:shadow-sm transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-mono font-bold text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {batch.kode_batch}
                      </span>
                      <StatusBadge status={batch.status} label={batch.label} size="sm" />
                    </div>

                    <h3 className="font-extrabold text-slate-900 text-base line-clamp-1">
                      {batch.nama_produk}
                    </h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Kategori:{' '}
                      <span className="font-medium text-slate-700">
                        {batch.nama_kategori}
                      </span>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-200/80 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Sisa Stok:</span>
                        <span className="font-bold text-slate-800">
                          {batch.jumlah_stok} {batch.satuan}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Kedaluwarsa:</span>
                        <span className="font-semibold text-slate-800">
                          {formatDate(batch.tgl_kadaluarsa)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Sisa Waktu:</span>
                        <span
                          className={`font-bold ${
                            batch.sisaHari < 0
                              ? 'text-red-600'
                              : batch.sisaHari <= 7
                              ? 'text-orange-600'
                              : 'text-amber-700'
                          }`}
                        >
                          {batch.deskripsiWaktu}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/80">
                    <Link
                      href={`/batch/${batch.id_batch}`}
                      className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 active:scale-[0.99] transition-all shadow-xs"
                    >
                      <span>Tindak Lanjuti Batch</span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Guide / Tips */}
        <section className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-5 sm:p-6 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold">
                💡 Alur Cepat Terima Kardus Sembako
              </h3>
              <p className="text-xs text-emerald-100 mt-1 max-w-xl leading-relaxed">
                1. Klik tombol <strong>Scan Barang Masuk</strong> → 2. Pindai barcode kamera/USB atau ketik EAN-13 → 3. Masukkan jumlah kardus & tanggal kedaluwarsa → 4. Batch otomatis tersimpan dengan kode BCH-nnnn!
              </p>
            </div>
            <Link
              href="/scan"
              className="self-start sm:self-center shrink-0 px-4 py-2.5 bg-white text-emerald-800 font-bold text-xs rounded-xl hover:bg-emerald-50 shadow transition-colors"
            >
              Mulai Input Kardus Baru
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
