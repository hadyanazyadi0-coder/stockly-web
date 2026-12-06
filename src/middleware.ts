import { NextRequest, NextResponse } from 'next/server';

const PROTECTED_PATHS = [
  '/beranda',
  '/scan',
  '/pengingat',
  '/riwayat',
  '/batch',
  '/semua-batch',
  '/pengaturan',
  '/produk',
  '/supplier',
];
const AUTH_PATHS = ['/login', '/register'];
const COOKIE_NAME = 'stockly_session';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const cookie = req.cookies.get(COOKIE_NAME);
  const isLoggedIn = !!cookie?.value;

  // Redirect ke /beranda jika sudah login dan akses /login atau /register
  if (AUTH_PATHS.some((p) => pathname === p) && isLoggedIn) {
    return NextResponse.redirect(new URL('/beranda', req.url));
  }

  // Redirect ke /login jika belum login dan akses rute yang dilindungi
  if (PROTECTED_PATHS.some((p) => pathname.startsWith(p)) && !isLoggedIn) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/beranda/:path*',
    '/scan/:path*',
    '/pengingat/:path*',
    '/riwayat/:path*',
    '/batch/:path*',
    '/semua-batch/:path*',
    '/pengaturan/:path*',
    '/produk/:path*',
    '/supplier/:path*',
    '/login',
    '/register',
  ],
};
