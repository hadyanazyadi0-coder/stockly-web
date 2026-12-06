'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    nama_pengguna: '',
    nama_toko: '',
    email: '',
    kata_sandi: '',
    konfirmasi_sandi: '',
    ambang_mendesak: 7,
    ambang_waspada: 30,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.kata_sandi.length < 8) {
      setError('Kata sandi minimal harus 8 karakter.');
      return;
    }

    if (formData.kata_sandi !== formData.konfirmasi_sandi) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    const mendesak = Number(formData.ambang_mendesak);
    const waspada = Number(formData.ambang_waspada);

    if (mendesak < 1 || waspada <= mendesak) {
      setError('Ambang waspada harus lebih besar dari ambang mendesak (minimal H-1).');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama_pengguna: formData.nama_pengguna,
          nama_toko: formData.nama_toko,
          email: formData.email,
          kata_sandi: formData.kata_sandi,
          ambang_mendesak: mendesak,
          ambang_waspada: waspada,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.pesan || 'Gagal mendaftar akun.');
        setLoading(false);
        return;
      }

      router.push('/beranda');
      router.refresh();
    } catch (err: any) {
      setError('Terjadi masalah jaringan saat registrasi.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-100 flex flex-col justify-center py-10 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 items-center justify-center text-white font-black text-3xl shadow-lg mb-3">
          S
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Daftar Akun Toko Baru
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Mulai pantau tanggal kedaluwarsa sembako dengan mudah
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-lg px-4">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-100 sm:px-10">
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <span className="text-red-500 font-bold">⚠️</span>
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Nama Pengelola
                </label>
                <input
                  type="text"
                  name="nama_pengguna"
                  required
                  value={formData.nama_pengguna}
                  onChange={handleChange}
                  placeholder="Contoh: Bu Siti"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Nama Toko Sembako
                </label>
                <input
                  type="text"
                  name="nama_toko"
                  required
                  value={formData.nama_toko}
                  onChange={handleChange}
                  placeholder="Contoh: Toko Makmur"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Alamat Email Toko
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="nama@tokomu.id"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Kata Sandi (Min 8 Karakter)
                </label>
                <input
                  type="password"
                  name="kata_sandi"
                  required
                  value={formData.kata_sandi}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Konfirmasi Sandi
                </label>
                <input
                  type="password"
                  name="konfirmasi_sandi"
                  required
                  value={formData.konfirmasi_sandi}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                />
              </div>
            </div>

            {/* Pengaturan Ambang Waspada & Mendesak */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                ⚙️ Pengaturan Ambang Pengingat (Hari)
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Ambang Mendesak (H-)
                  </label>
                  <input
                    type="number"
                    name="ambang_mendesak"
                    min="1"
                    max="60"
                    required
                    value={formData.ambang_mendesak}
                    onChange={handleChange}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                  <span className="text-[10px] text-slate-500">Standar: 7 hari</span>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Ambang Waspada (H-)
                  </label>
                  <input
                    type="number"
                    name="ambang_waspada"
                    min="2"
                    max="180"
                    required
                    value={formData.ambang_waspada}
                    onChange={handleChange}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                  <span className="text-[10px] text-slate-500">Standar: 30 hari</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 text-sm"
            >
              {loading ? 'Mendaftarkan Akun...' : 'Daftar Akun Baru'}
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-slate-600">
            Sudah memiliki akun?{' '}
            <Link
              href="/login"
              className="font-bold text-emerald-600 hover:text-emerald-700 underline"
            >
              Masuk di sini
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
