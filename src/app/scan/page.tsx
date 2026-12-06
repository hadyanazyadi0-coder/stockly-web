'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import CameraBarcodeScanner from '@/components/CameraBarcodeScanner';
import { validasiBarcode } from '@/lib/validasi-ean13';

export default function ScanPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [barcode, setBarcode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [notFoundModal, setNotFoundModal] = useState<string | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // Auto-focus barcode input on load
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleProcessBarcode = async (inputCode: string) => {
    const cleanCode = inputCode.trim();
    if (!cleanCode) return;

    setError('');
    setNotFoundModal(null);

    // Validasi format EAN-13 (Fitur 13)
    const valResult = validasiBarcode(cleanCode);
    if (!valResult.valid) {
      setError(`Barcode tidak valid: ${valResult.pesan}`);
      return;
    }

    setLoading(true);

    try {
      // Cek apakah produk sudah ada di database (Fitur 14 & 16)
      const res = await fetch(`/api/produk?barcode=${encodeURIComponent(cleanCode)}`);
      const data = await res.json();

      if (res.ok && data.success && data.produk) {
        // Produk ditemukan -> lanjut ke input data kardus (Fitur 14)
        router.push(`/scan/data-kardus/${data.produk.id_produk}`);
      } else {
        // Produk belum terdaftar -> tawarkan input produk baru (Fitur 16)
        setNotFoundModal(cleanCode);
      }
    } catch (err: any) {
      setError('Terjadi masalah jaringan saat memeriksa barcode.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleProcessBarcode(barcode);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-md p-5 sm:p-8 transition-all">
          <div className="text-center max-w-md mx-auto mb-6">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl sm:text-3xl mx-auto mb-3 shadow-inner">
              📷
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Pindai Barcode Kardus
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Gunakan kamera HP/laptop, pemindai barcode USB, atau ketik 13 digit kode EAN-13 kemasan produk.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-start gap-2.5">
              <span className="text-base">⚠️</span>
              <div>
                <strong className="font-bold">Periksa Kembali Barcode:</strong>
                <p className="mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {/* Tombol Kamera Browser */}
          <div className="mb-5">
            <button
              type="button"
              onClick={() => setIsCameraOpen(true)}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-300 active:scale-[0.99] transition-all text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs"
            >
              <span className="text-lg">📷</span>
              <span>Pindai Langsung via Kamera Browser</span>
            </button>
          </div>

          <div className="relative flex items-center justify-center mb-5">
            <div className="border-t border-slate-200 w-full" />
            <span className="bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
              atau input manual / USB scanner
            </span>
            <div className="border-t border-slate-200 w-full" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Kode Barcode (EAN-13)
              </label>
              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Ketik atau pindai 13 digit..."
                  className="w-full px-4 py-3.5 rounded-xl border-2 border-slate-300 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 font-mono text-base sm:text-lg font-bold text-slate-900 tracking-wider text-center transition-all"
                />
                {barcode && (
                  <button
                    type="button"
                    onClick={() => {
                      setBarcode('');
                      inputRef.current?.focus();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    ✕
                  </button>
                )}
              </div>
              <div className="flex justify-between items-center text-[11px] text-slate-400 mt-1 px-1">
                <span>Panjang: {barcode.length} / 13 digit</span>
                <span>Standar GS1 EAN-13</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || barcode.length < 13}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all shadow-md shadow-emerald-600/20 disabled:opacity-40 disabled:cursor-not-allowed text-sm flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Memeriksa Barcode...</span>
              ) : (
                <>
                  <span>Lanjutkan ke Input Kardus</span>
                  <span>→</span>
                </>
              )}
            </button>
          </form>

          {/* Barcode Uji Coba Cepat (Untuk Pengujian & Evaluasi) */}
          <div className="mt-8 pt-6 border-t border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
              🧪 Barcode Uji Coba Cepat (Klik untuk mencoba):
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setBarcode('8991234567891');
                  handleProcessBarcode('8991234567891');
                }}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-left transition-colors"
              >
                <div className="font-bold text-slate-800">Aqua 600ml (Barcode Uji)</div>
                <div className="font-mono text-slate-500 text-[11px]">8991234567891</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBarcode('8990000000013');
                  handleProcessBarcode('8990000000013');
                }}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-left transition-colors"
              >
                <div className="font-bold text-slate-800">Chitato Original 68g</div>
                <div className="font-mono text-slate-500 text-[11px]">8990000000013</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setBarcode('8990000000020');
                  handleProcessBarcode('8990000000020');
                }}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-left transition-colors"
              >
                <div className="font-bold text-slate-800">Beras Premium 5kg</div>
                <div className="font-mono text-slate-500 text-[11px]">8990000000020</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  // Barcode baru valid EAN-13 untuk tes alur produk baru
                  setBarcode('8992753112217');
                  handleProcessBarcode('8992753112217');
                }}
                className="p-2.5 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 hover:bg-amber-100/60 text-left transition-colors"
              >
                <div className="font-bold text-amber-900">✨ Produk Baru (Belum Terdaftar)</div>
                <div className="font-mono text-amber-700 text-[11px]">8992753112217 (Tes Alur Baru)</div>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Modal Produk Belum Terdaftar (Fitur 16) */}
      {notFoundModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-2xl mx-auto">
              🔍
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-900">
                Produk Belum Terdaftar
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Barcode <span className="font-mono font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">{notFoundModal}</span> belum ada di katalog toko Anda.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              Apakah Anda ingin mendaftarkan nama produk ini terlebih dahulu sebelum menginput kardus batch?
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNotFoundModal(null)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
              >
                Batal / Scan Ulang
              </button>
              <button
                type="button"
                onClick={() => router.push(`/scan/produk-baru?barcode=${notFoundModal}`)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
              >
                + Tambah Produk Baru
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Scanner Kamera Browser (html5-qrcode) */}
      <CameraBarcodeScanner
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onScanSuccess={(code) => {
          setIsCameraOpen(false);
          setBarcode(code);
          handleProcessBarcode(code);
        }}
      />
    </div>
  );
}
