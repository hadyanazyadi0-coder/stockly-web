import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Stockly - Pengelolaan dan Pemantauan Tanggal Kedaluwarsa',
  description: 'Aplikasi DBMS Pemantauan Stok dan Tanggal Kedaluwarsa untuk Toko Sembako',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="antialiased bg-slate-50 text-slate-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}
