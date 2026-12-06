'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ExportLaporanMenuProps {
  disabled?: boolean;
  onExportExcel: () => Promise<void> | void;
  onExportPDF: () => Promise<void> | void;
}

export default function ExportLaporanMenu({
  disabled = false,
  onExportExcel,
  onExportPDF,
}: ExportLaporanMenuProps) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const triggerExport = async (type: 'excel' | 'pdf') => {
    setExporting(type);
    setOpen(false);
    try {
      if (type === 'excel') {
        await onExportExcel();
      } else {
        await onExportPDF();
      }
    } finally {
      setExporting(null);
    }
  };

  return (
    <div ref={menuRef} className="relative inline-block text-left">
      <button
        type="button"
        disabled={disabled || exporting !== null}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:border-slate-400 active:scale-[0.98] transition-all shadow-xs text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span>{exporting ? '⏳' : '📥'}</span>
        <span>
          {exporting === 'excel'
            ? 'Menyiapkan Excel...'
            : exporting === 'pdf'
            ? 'Menyiapkan PDF...'
            : 'Ekspor Laporan'}
        </span>
        <svg
          className={`w-4 h-4 text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-40">
          <button
            type="button"
            onClick={() => triggerExport('excel')}
            className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-2.5 transition-colors"
          >
            <span className="text-base">📊</span>
            <div>
              <div>Unduh Excel (.xlsx)</div>
              <div className="text-[10px] font-medium text-slate-400">
                Format spreadsheet lengkap
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => triggerExport('pdf')}
            className="w-full px-4 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-red-50 hover:text-red-800 flex items-center gap-2.5 transition-colors"
          >
            <span className="text-base">📄</span>
            <div>
              <div>Unduh PDF (.pdf)</div>
              <div className="text-[10px] font-medium text-slate-400">
                Siap cetak & arsip toko
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
