'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';

interface PengaturanData {
  id_pengguna: number;
  nama_pengguna: string;
  email: string;
  nama_toko: string;
  ambang_waspada: number;
  ambang_mendesak: number;
}

export default function PengaturanPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<PengaturanData | null>(null);

  const [ambangWaspada, setAmbangWaspada] = useState<number>(30);
  const [ambangMendesak, setAmbangMendesak] = useState<number>(7);

  const [pesanSukses, setPesanSukses] = useState('');
  const [pesanError, setPesanError] = useState('');

  const loadPengaturan = async () => {
    try {
      const res = await fetch('/api/pengaturan');
      const resData = await res.json();
      if (res.ok && resData.success && resData.pengaturan) {
        setData(resData.pengaturan);
        setAmbangWaspada(resData.pengaturan.ambang_waspada);
        setAmbangMendesak(resData.pengaturan.ambang_mendesak);
      }
    } catch (err) {
      console.error('Error fetching pengaturan:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPengaturan();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesanSukses('');
    setPesanError('');

    // Validasi di sisi klien sesuai Fitur 34.6
    if (ambangMendesak < 1) {
      setPesanError('Ambang batas mendesak minimal bernilai 1 hari.');
      return;
    }

    if (ambangWaspada <= ambangMendesak) {
      setPesanError(
        `Ambang waspada (${ambangWaspada} hari) harus lebih besar dari ambang mendesak (${ambangMendesak} hari).`
      );
      return;
    }

    if (ambangWaspada > 365 || ambangMendesak > 365) {
      setPesanError('Ambang batas maksimal adalah 365 hari.');
      return;
    }

    setSaving(true);

    try {
      const res = await fetch('/api/pengaturan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ambang_waspada: ambangWaspada,
          ambang_mendesak: ambangMendesak,
        }),
      });

      const resData = await res.json();

      if (!res.ok || !resData.success) {
        setPesanError(resData.pesan || 'Gagal menyimpan pengaturan.');
        return;
      }

      setPesanSukses(resData.pesan || 'Pengaturan disimpan');
      await loadPengaturan();
    } catch (err: any) {
      setPesanError('Terjadi kesalahan jaringan saat menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const terapkanPreset = (waspada: number, mendesak: number) => {
    setAmbangWaspada(waspada);
    setAmbangMendesak(mendesak);
    setPesanError('');
    setPesanSukses('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Link href="/beranda" className="hover:text-emerald-700">
            Beranda
          </Link>
          <span>/</span>
          <span className="font-bold text-slate-800">Pengaturan Toko</span>
        </div>

        {/* Header Halaman */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl shadow-inner">
              ⚙️
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Pengaturan Ambang Batas Peringatan
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Atur jangka waktu peringatan kedaluwarsa sembako untuk toko Anda (Fitur 34).
              </p>
            </div>
          </div>
        </div>

        {/* Notifikasi feedback */}
        {pesanSukses && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in">
            <span className="text-base">✓</span>
            <span>{pesanSukses}! Ambang batas baru aktif dan pengingat telah diperbarui.</span>
          </div>
        )}

        {pesanError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-semibold flex items-center gap-2.5 animate-in fade-in">
            <span className="text-base">⚠️</span>
            <span>{pesanError}</span>
          </div>
        )}

        {/* Formulir Pengaturan */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <span>⏱️</span>
              <span>Konfigurasi Hari Sebelum Kedaluwarsa</span>
            </h2>

            {loading ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                Memuat data pengaturan...
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Ambang Waspada */}
                  <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-black uppercase tracking-wider text-amber-900">
                        Ambang Waspada
                      </label>
                      <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                        H-{ambangWaspada}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-800/80 mb-3">
                      Peringatan kuning awal untuk persiapan diskon atau promosi barang.
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={ambangMendesak + 1}
                        max={365}
                        required
                        value={ambangWaspada}
                        onChange={(e) => setAmbangWaspada(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-white font-extrabold text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <span className="text-xs font-bold text-slate-600 whitespace-nowrap">
                        hari
                      </span>
                    </div>
                  </div>

                  {/* Ambang Mendesak */}
                  <div className="p-4 rounded-2xl bg-orange-50/50 border border-orange-200">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-black uppercase tracking-wider text-orange-900">
                        Ambang Mendesak
                      </label>
                      <span className="text-xs font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">
                        H-{ambangMendesak}
                      </span>
                    </div>
                    <p className="text-[11px] text-orange-800/80 mb-3">
                      Peringatan oranye mendesak untuk segera retur ke supplier atau cuci gudang.
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={ambangWaspada - 1}
                        required
                        value={ambangMendesak}
                        onChange={(e) => setAmbangMendesak(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-orange-300 bg-white font-extrabold text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                      />
                      <span className="text-xs font-bold text-slate-600 whitespace-nowrap">
                        hari
                      </span>
                    </div>
                  </div>
                </div>

                {/* Preset Cepat */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    ⚡ Rekomendasi Pengaturan Bawaan:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => terapkanPreset(30, 7)}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-colors ${
                        ambangWaspada === 30 && ambangMendesak === 7
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="font-bold">Standar Sembako</div>
                      <div className="text-[10px] text-slate-500">Waspada: 30 hr, Mendesak: 7 hr</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => terapkanPreset(14, 3)}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-colors ${
                        ambangWaspada === 14 && ambangMendesak === 3
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="font-bold">Cepat (Roti / Basah)</div>
                      <div className="text-[10px] text-slate-500">Waspada: 14 hr, Mendesak: 3 hr</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => terapkanPreset(60, 14)}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-colors ${
                        ambangWaspada === 60 && ambangMendesak === 14
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="font-bold">Grosir / Kaleng</div>
                      <div className="text-[10px] text-slate-500">Waspada: 60 hr, Mendesak: 14 hr</div>
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-xs text-slate-500">
                    Syarat aturan: <strong>Ambang Mendesak ≥ 1</strong> dan{' '}
                    <strong>Ambang Waspada &gt; Ambang Mendesak</strong>.
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="py-3 px-6 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 text-xs sm:text-sm"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Kolom Informasi & Simulasi Status */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
                📊 Simulasi Status Produk Anda
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-red-800">🔴 Kedaluwarsa</span>
                    <p className="text-[10px] text-red-600">Sisa hari ≤ 0</p>
                  </div>
                  <span className="font-bold text-red-700">Sudah lewat</span>
                </div>

                <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-orange-800">🟠 Mendesak</span>
                    <p className="text-[10px] text-orange-600">
                      Sisa 1 s/d {ambangMendesak} hari
                    </p>
                  </div>
                  <span className="font-bold text-orange-700">Tindakan segera</span>
                </div>

                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-amber-800">🟡 Waspada</span>
                    <p className="text-[10px] text-amber-600">
                      Sisa {ambangMendesak + 1} s/d {ambangWaspada} hari
                    </p>
                  </div>
                  <span className="font-bold text-amber-700">Pantau ketat</span>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-emerald-800">🟢 Aman</span>
                    <p className="text-[10px] text-emerald-600">
                      Sisa lebih dari {ambangWaspada} hari
                    </p>
                  </div>
                  <span className="font-bold text-emerald-700">Stok aman</span>
                </div>
              </div>
            </div>

            {/* Info Akun & Toko */}
            {data && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs text-xs space-y-2">
                <h3 className="font-bold uppercase tracking-wider text-slate-600 text-[11px]">
                  🏪 Info Profil Toko
                </h3>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Nama Toko</span>
                  <span className="font-bold text-slate-800">{data.nama_toko}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Pengelola</span>
                  <span className="font-bold text-slate-800">{data.nama_pengguna}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Email</span>
                  <span className="font-mono text-slate-700">{data.email}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
