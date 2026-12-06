'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import StatusBadge from '@/components/StatusBadge';

interface BatchDetail {
  id_batch: number;
  kode_batch: string;
  nama_produk: string;
  kode_barcode: string;
  satuan: string;
  nama_kategori: string;
  nama_supplier?: string;
  jumlah_stok: number;
  tgl_masuk: string;
  tgl_kadaluarsa: string;
  sisaHari: number;
  deskripsiWaktu: string;
  status: string;
  label: string;
}

export default function BatchTersimpanPage() {
  const params = useParams();
  const idBatch = Number(params?.id_batch);
  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBatch() {
      if (!idBatch) return;
      try {
        const res = await fetch(`/api/batch/${idBatch}`);
        if (res.ok) {
          const data = await res.json();
          if (data.batch) setBatch(data.batch);
        }
      } catch (err) {
        console.error('Error loading saved batch:', err);
      } finally {
        setLoading(false);
      }
    }

    loadBatch();
  }, [idBatch]);

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-xl w-full mx-auto px-4 sm:px-6 py-10 flex items-center justify-center">
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-8 w-full text-center">
          {loading ? (
            <div className="py-12 text-slate-400 text-sm">
              Memuat data batch yang baru disimpan...
            </div>
          ) : !batch ? (
            <div className="py-8">
              <p className="text-red-600 font-bold">Data batch tidak ditemukan.</p>
              <Link
                href="/beranda"
                className="mt-4 inline-block px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold"
              >
                Kembali ke Beranda
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header Icon */}
              <div>
                <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-3xl mx-auto shadow-inner mb-3">
                  ✓
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                  Sukses Tersimpan
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                  Kardus Batch Berhasil Dicatat!
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Sistem telah menetapkan kode batch unik untuk kardus ini.
                </p>
              </div>

              {/* Kode Batch Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-800 text-white shadow-md">
                <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                  Kode Batch Otomatis
                </div>
                <div className="text-3xl font-mono font-black tracking-widest text-emerald-400 mt-1">
                  {batch.kode_batch}
                </div>
              </div>

              {/* Detail Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2.5 text-xs sm:text-sm">
                <div className="flex justify-between py-1 border-b border-slate-200/70">
                  <span className="text-slate-500">Nama Produk:</span>
                  <span className="font-extrabold text-slate-900 text-right">
                    {batch.nama_produk}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-200/70">
                  <span className="text-slate-500">Barcode EAN-13:</span>
                  <span className="font-mono font-bold text-slate-700">
                    {batch.kode_barcode}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-200/70">
                  <span className="text-slate-500">Kategori & Satuan:</span>
                  <span className="font-semibold text-slate-800">
                    {batch.nama_kategori} ({batch.satuan})
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-200/70">
                  <span className="text-slate-500">Jumlah Isi Kardus:</span>
                  <span className="font-black text-emerald-700 text-base">
                    {batch.jumlah_stok} {batch.satuan}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-200/70">
                  <span className="text-slate-500">Tanggal Masuk:</span>
                  <span className="font-medium text-slate-800">
                    {formatDate(batch.tgl_masuk)}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-200/70">
                  <span className="text-slate-500">Tanggal Kedaluwarsa:</span>
                  <span className="font-bold text-slate-900">
                    {formatDate(batch.tgl_kadaluarsa)}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-1">
                  <span className="text-slate-500">Status Awal:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">
                      {batch.deskripsiWaktu}
                    </span>
                    <StatusBadge status={batch.status} label={batch.label} size="sm" />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <Link
                  href="/scan"
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-600/20 text-sm flex items-center justify-center gap-2"
                >
                  <span>📦 Scan Barang Masuk Lagi</span>
                </Link>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/batch/${batch.id_batch}`}
                    className="py-2.5 px-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors"
                  >
                    Detail Batch
                  </Link>
                  <Link
                    href="/beranda"
                    className="py-2.5 px-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors"
                  >
                    Kembali ke Beranda
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
