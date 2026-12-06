'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import StatusBadge from '@/components/StatusBadge';

interface NotifikasiItem {
  id_notifikasi: number;
  id_batch: number;
  jenis_pengingat: 'waspada' | 'mendesak' | 'kadaluarsa';
  waktu_notifikasi: string;
  status_baca: boolean;
  kode_batch: string;
  jumlah_stok: number;
  tgl_kadaluarsa: string;
  id_produk: number;
  nama_produk: string;
  satuan: string;
  sisaHari: number;
  deskripsiWaktu: string;
  isHariIni: boolean;
}

function PengingatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeFilter = searchParams.get('filter') || 'semua';

  const [hariIniList, setHariIniList] = useState<NotifikasiItem[]>([]);
  const [sebelumnyaList, setSebelumnyaList] = useState<NotifikasiItem[]>([]);
  const [lencana, setLencana] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [ambang, setAmbang] = useState({ waspada: 30, mendesak: 7 });

  const fetchNotifikasi = async () => {
    setLoading(true);
    try {
      const q = activeFilter !== 'semua' ? `?filter=${activeFilter}` : '';
      const [res, meRes] = await Promise.all([
        fetch(`/api/pengingat${q}`),
        fetch('/api/auth/me'),
      ]);
      if (res.ok) {
        const data = await res.json();
        setHariIniList(data.kelompok?.hariIni || []);
        setSebelumnyaList(data.kelompok?.sebelumnya || []);
        setLencana(data.lencanaBelumDibaca || 0);
      }
      if (meRes.ok) {
        const meData = await meRes.json();
        if (meData.user) {
          setAmbang({
            waspada: meData.user.ambang_waspada ?? 30,
            mendesak: meData.user.ambang_mendesak ?? 7,
          });
        }
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifikasi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFilter]);

  const handleFilterChange = (filter: string) => {
    if (filter === 'semua') {
      router.push('/pengingat');
    } else {
      router.push(`/pengingat?filter=${filter}`);
    }
  };

  // Tandai 1 Notifikasi Dibaca (Fitur 24)
  const handleMarkAsRead = async (id_notifikasi: number) => {
    try {
      const res = await fetch('/api/pengingat', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_notifikasi }),
      });
      if (res.ok) {
        fetchNotifikasi();
      }
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  // Tandai Semua Dibaca (Fitur 24)
  const handleMarkAllRead = async () => {
    setActionLoading(true);
    try {
      const res = await fetch('/api/pengingat', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tandai_semua: true }),
      });
      if (res.ok) {
        fetchNotifikasi();
      }
    } catch (err) {
      console.error('Failed to mark all read:', err);
    } finally {
      setActionLoading(false);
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

  const tabs = [
    { id: 'semua', label: 'Semua Pengingat' },
    { id: 'mendesak', label: `Mendesak (≤H-${ambang.mendesak})` },
    { id: 'waspada', label: `Waspada (≤H-${ambang.waspada})` },
    { id: 'kadaluarsa', label: 'Kedaluwarsa' },
  ];

  const renderNotifCard = (item: NotifikasiItem) => {
    const isUnread = !item.status_baca;
    return (
      <div
        key={item.id_notifikasi}
        className={`p-4 sm:p-5 rounded-2xl border transition-all ${
          isUnread
            ? 'bg-amber-50/40 border-amber-300 shadow-xs ring-1 ring-amber-200'
            : 'bg-white border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 mt-0.5 ${
                item.jenis_pengingat === 'kadaluarsa'
                  ? 'bg-red-100 text-red-600'
                  : item.jenis_pengingat === 'mendesak'
                  ? 'bg-orange-100 text-orange-600'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {item.jenis_pengingat === 'kadaluarsa'
                ? '🚨'
                : item.jenis_pengingat === 'mendesak'
                ? '⏳'
                : '🔔'}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {item.kode_batch}
                </span>
                <StatusBadge status={item.jenis_pengingat} size="sm" />
                {isUnread && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-full">
                    BARU
                  </span>
                )}
              </div>

              <h3 className="font-extrabold text-base text-slate-900">
                {item.nama_produk}
              </h3>

              <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  Sisa Stok:{' '}
                  <strong className="text-slate-800">
                    {item.jumlah_stok} {item.satuan}
                  </strong>
                </span>
                <span>
                  Kedaluwarsa:{' '}
                  <strong className="text-slate-800">
                    {formatDate(item.tgl_kadaluarsa)}
                  </strong>
                </span>
                <span
                  className={`font-bold ${
                    item.sisaHari < 0
                      ? 'text-red-600'
                      : item.sisaHari <= 7
                      ? 'text-orange-600'
                      : 'text-amber-700'
                  }`}
                >
                  {item.deskripsiWaktu}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60 w-full sm:w-auto justify-end">
            {isUnread && (
              <button
                type="button"
                onClick={() => handleMarkAsRead(item.id_notifikasi)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-semibold"
              >
                Tandai Dibaca
              </button>
            )}

            <Link
              href={`/batch/${item.id_batch}`}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center gap-1"
            >
              <span>Tindak Lanjuti</span>
              <span>→</span>
            </Link>
          </div>
        </div>
      </div>
    );
  };

  const totalNotif = hariIniList.length + sebelumnyaList.length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header & Mark All Read */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Pengingat Kedaluwarsa
              </h1>
              {lencana > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-red-500 text-white text-xs font-extrabold">
                  {lencana} belum dibaca
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Notifikasi otomatis untuk batch sembako yang mendekati atau telah lewat tempo.
            </p>
          </div>

          {lencana > 0 && (
            <button
              onClick={handleMarkAllRead}
              disabled={actionLoading}
              className="self-start sm:self-center px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold shadow-xs disabled:opacity-50"
            >
              {actionLoading ? 'Memproses...' : '✓ Tandai Semua Telah Dibaca'}
            </button>
          )}
        </div>

        {/* Filter Tabs (Fitur 25) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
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

        {/* Content Area */}
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-32 bg-slate-200 rounded" />
                    <div className="h-5 w-52 bg-slate-200 rounded" />
                    <div className="h-3 w-64 bg-slate-100 rounded" />
                  </div>
                </div>
                <div className="h-9 w-28 bg-slate-200 rounded-xl self-end sm:self-center" />
              </div>
            ))}
          </div>
        ) : totalNotif === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 sm:p-12 text-center shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 text-3xl flex items-center justify-center mx-auto mb-3">
              🔔
            </div>
            <h3 className="text-base font-bold text-slate-800">
              Tidak Ada Pengingat Pada Kategori Ini
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Sistem akan otomatis membuat pengingat saat ada batch stok yang mendekati ambang waspada (H-{ambang.waspada}) atau mendesak (H-{ambang.mendesak}).
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {activeFilter !== 'semua' && (
                <button
                  type="button"
                  onClick={() => handleFilterChange('semua')}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold"
                >
                  Lihat Semua Pengingat
                </button>
              )}
              <Link
                href="/pengaturan"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition-colors"
              >
                ⚙️ Atur Ambang Peringatan
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Kelompok: Hari Ini (Fitur 23) */}
            {hariIniList.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                    Hari Ini ({hariIniList.length})
                  </h2>
                </div>
                <div className="space-y-3">
                  {hariIniList.map(renderNotifCard)}
                </div>
              </section>
            )}

            {/* Kelompok: Sebelumnya (Fitur 23) */}
            {sebelumnyaList.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                    Sebelumnya ({sebelumnyaList.length})
                  </h2>
                </div>
                <div className="space-y-3">
                  {sebelumnyaList.map(renderNotifCard)}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function PengingatPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Memuat pengingat...</div>}>
      <PengingatContent />
    </Suspense>
  );
}
