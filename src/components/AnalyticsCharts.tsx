'use client';

import React, { useMemo, useState } from 'react';

export interface StatusSummaryChartData {
  totalExpired: number;
  totalMendesak: number;
  totalWaspada: number;
  totalAman: number;
  ambangMendesak: number;
  ambangWaspada: number;
}

export interface MonthlyTrendPoint {
  bulan: string; // 'YYYY-MM'
  diskon: number;
  retur: number;
  dibuang: number;
  total_unit?: number;
}

interface AnalyticsChartsProps {
  summary: StatusSummaryChartData | null;
  trendBulanan: MonthlyTrendPoint[];
  loading: boolean;
}

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function formatMonthLabel(ym: string): string {
  const [yearStr, monthStr] = ym.split('-');
  const monthIdx = Number(monthStr) - 1;
  if (monthIdx >= 0 && monthIdx < 12) {
    return `${MONTH_SHORT_ID[monthIdx]} '${yearStr.slice(-2)}`;
  }
  return ym;
}

function buildLastSixMonthsTimeline(rawTrend: MonthlyTrendPoint[]): MonthlyTrendPoint[] {
  const map = new Map<string, MonthlyTrendPoint>();
  for (const row of rawTrend) {
    map.set(row.bulan, {
      bulan: row.bulan,
      diskon: Number(row.diskon) || 0,
      retur: Number(row.retur) || 0,
      dibuang: Number(row.dibuang) || 0,
      total_unit: Number(row.total_unit) || 0,
    });
  }

  const now = new Date();
  const result: MonthlyTrendPoint[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    result.push(
      map.get(key) || {
        bulan: key,
        diskon: 0,
        retur: 0,
        dibuang: 0,
        total_unit: 0,
      }
    );
  }
  return result;
}

export default function AnalyticsCharts({
  summary,
  trendBulanan,
  loading,
}: AnalyticsChartsProps) {
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const statusSegments = useMemo(() => {
    const aman = summary?.totalAman ?? 0;
    const waspada = summary?.totalWaspada ?? 0;
    const mendesak = summary?.totalMendesak ?? 0;
    const expired = summary?.totalExpired ?? 0;

    return [
      {
        key: 'aman',
        label: 'Aman',
        count: aman,
        color: '#10b981', // emerald-500
        bgClass: 'bg-emerald-500',
        textClass: 'text-emerald-700',
        badgeBg: 'bg-emerald-50 border-emerald-200',
      },
      {
        key: 'waspada',
        label: `Waspada (H-${summary?.ambangWaspada ?? 30})`,
        count: waspada,
        color: '#f59e0b', // amber-500
        bgClass: 'bg-amber-500',
        textClass: 'text-amber-700',
        badgeBg: 'bg-amber-50 border-amber-200',
      },
      {
        key: 'mendesak',
        label: `Mendesak (H-${summary?.ambangMendesak ?? 7})`,
        count: mendesak,
        color: '#f97316', // orange-500
        bgClass: 'bg-orange-500',
        textClass: 'text-orange-700',
        badgeBg: 'bg-orange-50 border-orange-200',
      },
      {
        key: 'kadaluarsa',
        label: 'Kedaluwarsa',
        count: expired,
        color: '#ef4444', // red-500
        bgClass: 'bg-red-500',
        textClass: 'text-red-700',
        badgeBg: 'bg-red-50 border-red-200',
      },
    ];
  }, [summary]);

  const totalActiveBatches = useMemo(
    () => statusSegments.reduce((acc, s) => acc + s.count, 0),
    [statusSegments]
  );

  const timeline = useMemo(
    () => buildLastSixMonthsTimeline(trendBulanan),
    [trendBulanan]
  );

  const totalTrendActions = useMemo(
    () => timeline.reduce((acc, m) => acc + m.diskon + m.retur + m.dibuang, 0),
    [timeline]
  );

  const maxBarValue = useMemo(() => {
    const maxVal = timeline.reduce(
      (max, m) => Math.max(max, m.diskon, m.retur, m.dibuang),
      0
    );
    return Math.max(4, Math.ceil(maxVal * 1.2));
  }, [timeline]);

  if (loading) {
    return (
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {[1, 2].map((idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs animate-pulse space-y-4"
          >
            <div className="flex justify-between items-center">
              <div className="h-5 w-44 bg-slate-200 rounded-lg" />
              <div className="h-4 w-20 bg-slate-100 rounded-lg" />
            </div>
            <div className="h-48 bg-slate-100 rounded-xl" />
            <div className="grid grid-cols-2 gap-2">
              <div className="h-9 bg-slate-100 rounded-xl" />
              <div className="h-9 bg-slate-100 rounded-xl" />
            </div>
          </div>
        ))}
      </section>
    );
  }

  // Perhitungan SVG Donut
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  const activeHoverSegment = statusSegments.find((s) => s.key === hoveredStatus);
  const activeMonthPoint = timeline.find((m) => m.bulan === hoveredMonth);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
      {/* Kartu 1: Grafik Donat Komposisi Status Stok */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between transition-all hover:shadow-sm">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <span>📊</span>
              <span>Komposisi Status Stok</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribusi seluruh batch aktif di toko berdasarkan tingkat urgensi
            </p>
          </div>
          <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {totalActiveBatches} Batch Aktif
          </span>
        </div>

        {totalActiveBatches === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-10 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
            <span className="text-3xl mb-2">📦</span>
            <p className="text-sm font-bold text-slate-700">Belum Ada Stok Aktif</p>
            <p className="text-xs text-slate-500 mt-0.5 max-w-xs">
              Pindai kardus masuk untuk melihat visualisasi komposisi status stok toko Anda.
            </p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
            {/* Donut SVG */}
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="22"
                />
                {statusSegments.map((seg) => {
                  if (seg.count === 0) return null;
                  const pct = seg.count / totalActiveBatches;
                  const dashLength = pct * circumference;
                  const dashOffset = -cumulativePercent * circumference;
                  cumulativePercent += pct;
                  const isHovered = hoveredStatus === seg.key;

                  return (
                    <circle
                      key={seg.key}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isHovered ? 26 : 22}
                      strokeDasharray={`${dashLength} ${circumference}`}
                      strokeDashoffset={dashOffset}
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setHoveredStatus(seg.key)}
                      onMouseLeave={() => setHoveredStatus(null)}
                    />
                  );
                })}
              </svg>

              {/* Center readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                <span className="text-2xl font-black text-slate-900 leading-none">
                  {activeHoverSegment ? activeHoverSegment.count : totalActiveBatches}
                </span>
                <span className="text-[11px] font-bold text-slate-500 mt-1 line-clamp-1">
                  {activeHoverSegment
                    ? `${Math.round(
                        (activeHoverSegment.count / totalActiveBatches) * 100
                      )}% ${activeHoverSegment.label.split(' ')[0]}`
                    : 'Total Batch'}
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="w-full grid grid-cols-2 sm:grid-cols-1 gap-2">
              {statusSegments.map((seg) => {
                const pct =
                  totalActiveBatches > 0
                    ? Math.round((seg.count / totalActiveBatches) * 100)
                    : 0;
                const isHovered = hoveredStatus === seg.key;

                return (
                  <div
                    key={seg.key}
                    onMouseEnter={() => setHoveredStatus(seg.key)}
                    onMouseLeave={() => setHoveredStatus(null)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                      isHovered
                        ? `${seg.badgeBg} shadow-xs scale-[1.01]`
                        : 'border-slate-100 bg-slate-50/70 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.bgClass}`}
                      />
                      <span className="text-xs font-semibold text-slate-700 truncate">
                        {seg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <span className={`text-xs font-black ${seg.textClass}`}>
                        {seg.count}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400">
                        ({pct}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Kartu 2: Grafik Batang Tren Tindakan Bulanan */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between transition-all hover:shadow-sm">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <span>📈</span>
              <span>Tren Tindakan Bulanan</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Aktivitas Diskon, Retur, & Dibuang selama 6 bulan terakhir
            </p>
          </div>
          <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {totalTrendActions} Aksi
          </span>
        </div>

        {/* Tooltip / Ringkasan Hover */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 min-h-[28px]">
          <div className="flex items-center gap-3 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
              Diskon
            </span>
            <span className="inline-flex items-center gap-1.5 text-blue-700">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-500" />
              Retur
            </span>
            <span className="inline-flex items-center gap-1.5 text-red-700">
              <span className="w-2.5 h-2.5 rounded-xs bg-red-500" />
              Dibuang
            </span>
          </div>

          {activeMonthPoint && (
            <div className="text-[11px] font-semibold bg-slate-900 text-white px-2.5 py-1 rounded-lg">
              {formatMonthLabel(activeMonthPoint.bulan)}: {activeMonthPoint.diskon} Diskon ·{' '}
              {activeMonthPoint.retur} Retur · {activeMonthPoint.dibuang} Dibuang
            </div>
          )}
        </div>

        {totalTrendActions === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-10 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
            <span className="text-3xl mb-2">📉</span>
            <p className="text-sm font-bold text-slate-700">
              Belum Ada Riwayat Tindakan
            </p>
            <p className="text-xs text-slate-500 mt-0.5 max-w-xs">
              Tindakan diskon, retur, atau pemusnahan yang Anda catat akan muncul sebagai grafik tren di sini.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 420 185"
              className="w-full h-44 min-w-[300px]"
              role="img"
              aria-label="Grafik tren tindakan bulanan"
            >
              {/* Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                const y = 148 - ratio * 124;
                const val = Math.round(ratio * maxBarValue);
                return (
                  <g key={i}>
                    <line
                      x1="30"
                      y1={y}
                      x2="408"
                      y2={y}
                      stroke="#e2e8f0"
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                      strokeWidth="1"
                    />
                    <text
                      x="24"
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 text-[9px] font-semibold"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Bars per month */}
              {timeline.map((m, idx) => {
                const groupWidth = 62;
                const startX = 36 + idx * groupWidth;
                const barW = 13;
                const gap = 3;
                const isHovered = hoveredMonth === m.bulan;

                const bars = [
                  { val: m.diskon, color: '#10b981' },
                  { val: m.retur, color: '#3b82f6' },
                  { val: m.dibuang, color: '#ef4444' },
                ];

                return (
                  <g
                    key={m.bulan}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredMonth(m.bulan)}
                    onMouseLeave={() => setHoveredMonth(null)}
                  >
                    <rect
                      x={startX - 4}
                      y={16}
                      width={52}
                      height={136}
                      rx="6"
                      fill={isHovered ? '#f8fafc' : 'transparent'}
                    />
                    {bars.map((bar, bIdx) => {
                      const rawH = (bar.val / maxBarValue) * 124;
                      const h = bar.val > 0 ? Math.max(4, rawH) : 2;
                      const y = 148 - h;
                      return (
                        <rect
                          key={bIdx}
                          x={startX + bIdx * (barW + gap)}
                          y={y}
                          width={barW}
                          height={h}
                          rx="3"
                          fill={bar.val > 0 ? bar.color : '#e2e8f0'}
                          opacity={hoveredMonth && !isHovered ? 0.55 : 1}
                          className="transition-all duration-300"
                        />
                      );
                    })}
                    <text
                      x={startX + 22}
                      y={168}
                      textAnchor="middle"
                      className={`text-[10px] font-bold ${
                        isHovered ? 'fill-slate-900' : 'fill-slate-500'
                      }`}
                    >
                      {formatMonthLabel(m.bulan)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>
    </section>
  );
}
