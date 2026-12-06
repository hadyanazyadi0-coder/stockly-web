import React from 'react';

interface StatusBadgeProps {
  status: 'kadaluarsa' | 'mendesak' | 'waspada' | 'aman' | 'habis' | string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function StatusBadge({ status, label, size = 'md' }: StatusBadgeProps) {
  const getStyle = () => {
    switch (status) {
      case 'kadaluarsa':
        return 'bg-red-100 text-red-700 border-red-300';
      case 'mendesak':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'waspada':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'aman':
        return 'bg-emerald-100 text-emerald-700 border-emerald-300';
      case 'habis':
      default:
        return 'bg-slate-100 text-slate-600 border-slate-300';
    }
  };

  const getLabel = () => {
    if (label) return label;
    switch (status) {
      case 'kadaluarsa':
        return 'Kedaluwarsa';
      case 'mendesak':
        return 'Mendesak';
      case 'waspada':
        return 'Waspada';
      case 'aman':
        return 'Aman';
      case 'habis':
        return 'Stok Habis';
      default:
        return status;
    }
  };

  const sizeClass = {
    sm: 'px-2 py-0.5 text-xs font-medium',
    md: 'px-2.5 py-1 text-xs font-semibold',
    lg: 'px-3 py-1.5 text-sm font-bold',
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${getStyle()} ${sizeClass} transition-colors`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {getLabel()}
    </span>
  );
}
