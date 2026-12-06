'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function AturUlangSandiContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [checking, setChecking] = useState(true);
  const [isValidToken, setIsValidToken] = useState(false);
  const [userInfo, setUserInfo] = useState<{ email: string; nama_pengguna: string } | null>(null);
  const [checkError, setCheckError] = useState('');

  const [kataSandiBaru, setKataSandiBaru] = useState('');
  const [konfirmasiSandi, setKonfirmasiSandi] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  useEffect(() => {
    if (!token) {
      setChecking(false);
      setCheckError('Tautan tidak valid atau sudah kedaluwarsa');
      return;
    }

    const verifyToken = async () => {
      try {
        const res = await fetch(`/api/auth/atur-ulang-sandi?token=${encodeURIComponent(token)}`);
        const data = await res.json();

        if (res.ok && data.success && data.valid) {
          setIsValidToken(true);
          setUserInfo({ email: data.email, nama_pengguna: data.nama_pengguna });
        } else {
          setIsValidToken(false);
          setCheckError(data.pesan || 'Tautan tidak valid atau sudah kedaluwarsa');
        }
      } catch (err) {
        setCheckError('Gagal memverifikasi tautan atur ulang.');
      } finally {
        setChecking(false);
      }
    };

    verifyToken();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (kataSandiBaru.length < 8) {
      setSubmitError('Kata sandi baru minimal 8 karakter.');
      return;
    }

    if (kataSandiBaru !== konfirmasiSandi) {
      setSubmitError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/atur-ulang-sandi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          kata_sandi_baru: kataSandiBaru,
          konfirmasi_kata_sandi_baru: konfirmasiSandi,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setSubmitError(data.pesan || 'Gagal mengubah kata sandi.');
        return;
      }

      setSubmitSuccess(data.pesan || 'Kata sandi berhasil diatur ulang.');
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err: any) {
      setSubmitError('Terjadi gangguan koneksi saat menyimpan kata sandi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-100 sm:px-10 space-y-5">
      {checking ? (
        <div className="py-12 text-center text-slate-500 text-xs">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Memverifikasi tautan atur ulang sandi...
        </div>
      ) : !isValidToken ? (
        <div className="text-center space-y-4 py-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-2xl mx-auto">
            ⚠️
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Tautan Tidak Dapat Digunakan
            </h3>
            <p className="text-xs text-red-600 mt-1 font-medium">{checkError}</p>
            <p className="text-[11px] text-slate-500 mt-2">
              Tautan atur ulang mungkin telah kedaluwarsa (lebih dari 30 menit) atau sudah pernah digunakan sebelumnya.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/lupa-sandi"
              className="inline-block px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
            >
              Minta Tautan Baru →
            </Link>
          </div>
        </div>
      ) : submitSuccess ? (
        <div className="text-center space-y-3 py-4 animate-in fade-in">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl mx-auto">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Kata Sandi Berhasil Diperbarui!
          </h3>
          <p className="text-xs text-slate-600">
            {submitSuccess} Anda akan dialihkan ke halaman masuk...
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-block px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
            >
              Masuk Sekarang
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {userInfo && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <span className="text-slate-500">Mengatur ulang kata sandi untuk akun:</span>
              <div className="font-bold text-slate-800 mt-0.5">
                {userInfo.nama_pengguna} ({userInfo.email})
              </div>
            </div>
          )}

          {submitError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              ⚠️ {submitError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Kata Sandi Baru * (Min. 8 Karakter)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={kataSandiBaru}
              onChange={(e) => setKataSandiBaru(e.target.value)}
              placeholder="Minimal 8 karakter..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              Konfirmasi Kata Sandi Baru *
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={konfirmasiSandi}
              onChange={(e) => setKonfirmasiSandi(e.target.value)}
              placeholder="Ketik ulang kata sandi baru..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 text-xs sm:text-sm"
          >
            {submitting ? 'Menyimpan Kata Sandi...' : 'Simpan Kata Sandi Baru'}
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
  );
}

export default function AturUlangSandiPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 items-center justify-center text-white font-black text-3xl shadow-lg mb-3">
          S
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Atur Ulang Kata Sandi
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
          Buat kata sandi baru yang aman untuk akun toko Anda (Fitur 4).
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <Suspense
          fallback={
            <div className="bg-white p-8 rounded-2xl shadow-xl text-center text-xs text-slate-500">
              Memuat...
            </div>
          }
        >
          <AturUlangSandiContent />
        </Suspense>
      </div>
    </div>
  );
}
