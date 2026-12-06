'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function LupaSandiPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [pesan, setPesan] = useState('');
  const [simulasiUrl, setSimulasiUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesan('');
    setError('');
    setSimulasiUrl(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/lupa-sandi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.pesan || 'Terjadi kesalahan sistem.');
        return;
      }

      setPesan(data.pesan || 'Jika email terdaftar, tautan atur ulang telah dikirim.');
      if (data.simulasiUrl) {
        setSimulasiUrl(data.simulasiUrl);
      }
    } catch (err: any) {
      setError('Terjadi masalah jaringan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 items-center justify-center text-white font-black text-3xl shadow-lg mb-3">
          S
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Lupa Kata Sandi
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
          Masukkan alamat email akun pengelola toko Anda (Fitur 3).
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-100 sm:px-10 space-y-5">
          {pesan && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm space-y-2 animate-in fade-in">
              <div className="flex items-center gap-2 font-bold">
                <span>✓</span>
                <span>{pesan}</span>
              </div>
              <p className="text-[11px] text-emerald-700">
                Tautan atur ulang memiliki masa berlaku <strong>30 menit</strong> sejak dibuat.
              </p>
              {simulasiUrl && (
                <div className="pt-2 border-t border-emerald-200 mt-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 mb-1">
                    🧪 Simulasi Pengujian / Evaluasi:
                  </div>
                  <Link
                    href={simulasiUrl}
                    className="inline-block px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs break-all"
                  >
                    Buka Tautan Atur Ulang Sandi →
                  </Link>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-start gap-2">
              <span className="text-base">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {!pesan && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Alamat Email Akun
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="siti@tokomakmur.id"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900 placeholder-slate-400"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 text-xs sm:text-sm"
              >
                {loading ? 'Mengirim Permintaan...' : 'Kirim Tautan Atur Ulang'}
              </button>
            </form>
          )}

          <div className="pt-3 border-t border-slate-100 text-center">
            <Link
              href="/login"
              className="text-xs font-bold text-slate-500 hover:text-emerald-700 transition-colors"
            >
              ← Kembali ke Halaman Masuk
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
