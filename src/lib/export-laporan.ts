import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ExportBatchRow {
  kode_batch: string;
  nama_produk: string;
  kode_barcode: string;
  nama_kategori: string;
  nama_supplier?: string | null;
  jumlah_stok: number;
  satuan: string;
  tgl_masuk: string;
  tgl_kadaluarsa: string;
  deskripsiWaktu: string;
  label: string;
}

export interface ExportRiwayatRow {
  waktu_tindakan: string;
  kode_batch: string;
  nama_produk: string;
  nama_kategori: string;
  jenis_tindakan: string;
  jumlah: number;
  stok_sisa: number;
  satuan: string;
  catatan?: string | null;
}

function formatDateId(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function formatDateTimeId(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

function fileTimestamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function exportBatchToExcel(
  batches: ExportBatchRow[],
  filterLabel: string,
  namaToko = 'Stockly'
): void {
  const rows = batches.map((b, index) => ({
    No: index + 1,
    'Kode Batch': b.kode_batch,
    'Nama Produk': b.nama_produk,
    Barcode: b.kode_barcode,
    Kategori: b.nama_kategori,
    Supplier: b.nama_supplier || '-',
    'Sisa Stok': b.jumlah_stok,
    Satuan: b.satuan,
    'Tanggal Masuk': formatDateId(b.tgl_masuk),
    Kedaluwarsa: formatDateId(b.tgl_kadaluarsa),
    'Sisa Waktu': b.deskripsiWaktu,
    Status: b.label,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 5 },
    { wch: 12 },
    { wch: 26 },
    { wch: 16 },
    { wch: 18 },
    { wch: 20 },
    { wch: 10 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 14 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Batch Stok');
  const safeToko = namaToko.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const safeFilter = filterLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  XLSX.writeFile(
    workbook,
    `laporan-stok-${safeToko}-${safeFilter}-${fileTimestamp()}.xlsx`
  );
}

export function exportBatchToPDF(
  batches: ExportBatchRow[],
  filterLabel: string,
  namaToko = 'Stockly'
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const tanggalCetak = new Date().toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(`Laporan Rekap Batch Stok - ${namaToko}`, 14, 16);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Filter: ${filterLabel}  |  Total Data: ${batches.length} batch  |  Dicetak: ${tanggalCetak}`,
    14,
    23
  );

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Kode Batch',
        'Produk',
        'Kategori',
        'Supplier',
        'Stok',
        'Kedaluwarsa',
        'Sisa Waktu',
        'Status',
      ],
    ],
    body: batches.map((b, idx) => [
      idx + 1,
      b.kode_batch,
      `${b.nama_produk}\n(${b.kode_barcode})`,
      b.nama_kategori,
      b.nama_supplier || '-',
      `${b.jumlah_stok} ${b.satuan}`,
      formatDateId(b.tgl_kadaluarsa),
      b.deskripsiWaktu,
      b.label,
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  const safeToko = namaToko.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const safeFilter = filterLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`laporan-stok-${safeToko}-${safeFilter}-${fileTimestamp()}.pdf`);
}

export function exportRiwayatToExcel(
  riwayat: ExportRiwayatRow[],
  filterLabel: string,
  namaToko = 'Stockly'
): void {
  const rows = riwayat.map((r, index) => ({
    No: index + 1,
    'Waktu Tindakan': formatDateTimeId(r.waktu_tindakan),
    'Kode Batch': r.kode_batch,
    'Nama Produk': r.nama_produk,
    Kategori: r.nama_kategori,
    'Jenis Tindakan': r.jenis_tindakan.toUpperCase(),
    'Jumlah Ditindak': `${r.jumlah} ${r.satuan}`,
    'Sisa Stok': `${r.stok_sisa} ${r.satuan}`,
    Catatan: r.catatan || '-',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 5 },
    { wch: 20 },
    { wch: 12 },
    { wch: 26 },
    { wch: 18 },
    { wch: 15 },
    { wch: 16 },
    { wch: 14 },
    { wch: 34 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Riwayat Tindak Lanjut');
  const safeToko = namaToko.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const safeFilter = filterLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  XLSX.writeFile(
    workbook,
    `laporan-riwayat-${safeToko}-${safeFilter}-${fileTimestamp()}.xlsx`
  );
}

export function exportRiwayatToPDF(
  riwayat: ExportRiwayatRow[],
  filterLabel: string,
  namaToko = 'Stockly'
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const tanggalCetak = new Date().toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(`Laporan Riwayat Tindak Lanjut Stok - ${namaToko}`, 14, 16);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Filter: ${filterLabel}  |  Total Catatan: ${riwayat.length} tindakan  |  Dicetak: ${tanggalCetak}`,
    14,
    23
  );

  autoTable(doc, {
    startY: 28,
    head: [
      [
        'No',
        'Waktu Tindakan',
        'Kode Batch',
        'Produk',
        'Kategori',
        'Tindakan',
        'Jumlah',
        'Sisa Stok',
        'Catatan',
      ],
    ],
    body: riwayat.map((r, idx) => [
      idx + 1,
      formatDateTimeId(r.waktu_tindakan),
      r.kode_batch,
      r.nama_produk,
      r.nama_kategori,
      r.jenis_tindakan.toUpperCase(),
      `${r.jumlah} ${r.satuan}`,
      `${r.stok_sisa} ${r.satuan}`,
      r.catatan || '-',
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  const safeToko = namaToko.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const safeFilter = filterLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`laporan-riwayat-${safeToko}-${safeFilter}-${fileTimestamp()}.pdf`);
}
