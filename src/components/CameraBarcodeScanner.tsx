'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Html5Qrcode,
  Html5QrcodeScannerState,
  Html5QrcodeSupportedFormats,
} from 'html5-qrcode';

interface CameraBarcodeScannerProps {
  isOpen: boolean;
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

export default function CameraBarcodeScanner({
  isOpen,
  onScanSuccess,
  onClose,
}: CameraBarcodeScannerProps) {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isTransitioningRef = useRef<boolean>(false);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const sessionIdRef = useRef<number>(0);

  const onScanSuccessRef = useRef(onScanSuccess);
  useEffect(() => {
    onScanSuccessRef.current = onScanSuccess;
  }, [onScanSuccess]);

  const containerId = 'html5-qrcode-reader';

  const safeStopAndClear = async (instance: Html5Qrcode | null) => {
    if (!instance || isTransitioningRef.current) return;

    try {
      const state = instance.getState();
      if (
        state === Html5QrcodeScannerState.SCANNING ||
        state === Html5QrcodeScannerState.PAUSED
      ) {
        isTransitioningRef.current = true;
        try {
          await instance.stop();
        } finally {
          isTransitioningRef.current = false;
        }
      }

      if (
        instance.getState() === Html5QrcodeScannerState.NOT_STARTED &&
        typeof document !== 'undefined' &&
        document.getElementById(containerId)
      ) {
        instance.clear();
      }
    } catch (err) {
      isTransitioningRef.current = false;
      console.warn('Error stopping/clearing scanner:', err);
    }
  };

  useEffect(() => {
    const currentSessionId = ++sessionIdRef.current;

    if (!isOpen) {
      setIsStarting(false);
      setIsScanning(false);
      setCameraError(null);

      const instanceToStop = scannerRef.current;
      if (instanceToStop) {
        scannerRef.current = null;
        queueRef.current = queueRef.current
          .then(async () => {
            await safeStopAndClear(instanceToStop);
          })
          .catch(() => {});
      }
      return;
    }

    let isCancelled = false;

    // Tunggu sedikit agar container DOM ter-render & mencegah race condition React Strict Mode
    const timer = setTimeout(() => {
      if (isCancelled || currentSessionId !== sessionIdRef.current) return;

      queueRef.current = queueRef.current
        .then(async () => {
          if (isCancelled || currentSessionId !== sessionIdRef.current) return;
          if (
            typeof document === 'undefined' ||
            !document.getElementById(containerId)
          ) {
            return;
          }

          if (scannerRef.current) {
            await safeStopAndClear(scannerRef.current);
            scannerRef.current = null;
          }

          if (isCancelled || currentSessionId !== sessionIdRef.current) return;
          if (isTransitioningRef.current) return;

          setIsStarting(true);
          setIsScanning(false);
          setCameraError(null);

          let html5QrCode: Html5Qrcode | null = null;

          try {
            // Inisialisasi instance Html5Qrcode dengan format barcode 1D yang umum
            html5QrCode = new Html5Qrcode(containerId, {
              formatsToSupport: [
                Html5QrcodeSupportedFormats.EAN_13,
                Html5QrcodeSupportedFormats.EAN_8,
                Html5QrcodeSupportedFormats.UPC_A,
                Html5QrcodeSupportedFormats.UPC_E,
                Html5QrcodeSupportedFormats.CODE_128,
                Html5QrcodeSupportedFormats.CODE_39,
              ],
              verbose: false,
            });

            scannerRef.current = html5QrCode;

            if (html5QrCode.getState() !== Html5QrcodeScannerState.NOT_STARTED) {
              return;
            }

            // Utamakan kamera belakang (environment) untuk pemindaian kardus sembako
            const config = {
              fps: 10,
              qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
                const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
                const width = Math.max(180, Math.min(280, Math.floor(minEdge * 0.8)));
                const height = Math.max(120, Math.min(180, Math.floor(width * 0.65)));
                return { width, height };
              },
              aspectRatio: 1.0,
            };

            const activeInstance = html5QrCode;

            isTransitioningRef.current = true;
            try {
              await activeInstance.start(
                { facingMode: 'environment' },
                config,
                (decodedText) => {
                  if (isCancelled || currentSessionId !== sessionIdRef.current) return;

                  const callbackSession = ++sessionIdRef.current;
                  isCancelled = true;

                  // Getaran haptic jika browser mendukung
                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    navigator.vibrate(100);
                  }

                  // Hentikan kamera secara berurutan setelah pemindaian berhasil
                  queueRef.current = queueRef.current
                    .then(async () => {
                      await safeStopAndClear(activeInstance);
                      if (scannerRef.current === activeInstance) {
                        scannerRef.current = null;
                      }
                      if (callbackSession === sessionIdRef.current) {
                        setIsScanning(false);
                        onScanSuccessRef.current(decodedText);
                      }
                    })
                    .catch(() => {
                      setIsScanning(false);
                      onScanSuccessRef.current(decodedText);
                    });
                },
                () => {
                  // Callback frame scan error - biasa terjadi saat frame belum menangkap barcode
                }
              );
            } finally {
              isTransitioningRef.current = false;
            }

            // Jika efek sudah dibersihkan saat start() sedang menunggu kamera
            if (isCancelled || currentSessionId !== sessionIdRef.current) {
              await safeStopAndClear(activeInstance);
              if (scannerRef.current === activeInstance) {
                scannerRef.current = null;
              }
              return;
            }

            setIsScanning(true);
            setIsStarting(false);
          } catch (err: any) {
            isTransitioningRef.current = false;
            if (html5QrCode) {
              await safeStopAndClear(html5QrCode);
              if (scannerRef.current === html5QrCode) {
                scannerRef.current = null;
              }
            }

            if (!isCancelled && currentSessionId === sessionIdRef.current) {
              console.error('Camera scanner start error:', err);
              setIsStarting(false);
              setIsScanning(false);
              const errStr = err?.toString?.() || '';
              if (err?.name === 'NotAllowedError' || errStr.includes('Permission')) {
                setCameraError(
                  'Izin akses kamera ditolak. Berikan izin kamera di browser Anda.'
                );
              } else if (err?.name === 'NotFoundError' || errStr.includes('not found')) {
                setCameraError('Perangkat kamera tidak ditemukan di perangkat ini.');
              } else {
                setCameraError(
                  'Gagal menyalakan kamera: ' +
                    (err?.message || errStr || 'Periksa izin kamera Anda.')
                );
              }
            }
          }
        })
        .catch(() => {});
    }, 150);

    return () => {
      isCancelled = true;
      // eslint-disable-next-line react-hooks/exhaustive-deps
      sessionIdRef.current++;
      clearTimeout(timer);

      const instanceToStop = scannerRef.current;
      if (instanceToStop) {
        scannerRef.current = null;
        queueRef.current = queueRef.current
          .then(async () => {
            await safeStopAndClear(instanceToStop);
          })
          .catch(() => {});
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col">
        {/* Header Scanner */}
        <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 bg-slate-900/90 text-white">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
            <h3 className="font-bold text-sm sm:text-base">
              Pindai Barcode via Kamera
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Viewport Area */}
        <div className="relative bg-black flex-1 flex flex-col items-center justify-center min-h-[300px]">
          {isStarting && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white space-y-3 z-10 bg-slate-950/70">
              <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-300">Menghubungkan ke kamera...</p>
            </div>
          )}

          {cameraError && (
            <div className="p-6 text-center text-red-400 max-w-xs space-y-3">
              <span className="text-3xl block">📷🚫</span>
              <p className="text-xs font-semibold">{cameraError}</p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 text-slate-200 hover:bg-slate-700 rounded-xl text-xs font-bold"
              >
                Tutup & Gunakan Input Manual
              </button>
            </div>
          )}

          {/* Target Element untuk Html5Qrcode */}
          <div
            id={containerId}
            className="w-full max-w-[400px] overflow-hidden rounded-2xl"
          />

          {isScanning && !cameraError && (
            <div className="absolute bottom-4 left-4 right-4 bg-slate-900/80 backdrop-blur-xs text-slate-200 text-center py-2 px-3 rounded-xl text-xs border border-slate-700 shadow-md">
              Arahkan garis merah / kotak kamera tepat ke garis barcode kemasan produk
            </div>
          )}
        </div>

        {/* Footer controls */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Format: EAN-13 / GS1</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium transition-colors"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
