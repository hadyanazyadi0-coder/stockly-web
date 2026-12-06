import { cookies } from 'next/headers';
import crypto from 'crypto';

export interface UserSession {
  id_pengguna: number;
  email: string;
  nama_pengguna: string;
  nama_toko: string;
  ambang_waspada: number;
  ambang_mendesak: number;
}

const COOKIE_NAME = 'stockly_session';
const SECRET_KEY = process.env.JWT_SECRET || 'stockly_secret_key_super_secure_2026_kelompok5';

/**
 * Buat signed token sesi berbasis Base64URL + HMAC-SHA256
 */
export function createSessionToken(user: UserSession): string {
  const payload = JSON.stringify({
    ...user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 hari
  });

  const base64Payload = Buffer.from(payload).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SECRET_KEY)
    .update(base64Payload)
    .digest('base64url');

  return `${base64Payload}.${signature}`;
}

/**
 * Verifikasi dan decode signed token sesi
 */
export function verifySessionToken(token: string): UserSession | null {
  try {
    const [base64Payload, signature] = token.split('.');
    if (!base64Payload || !signature) return null;

    const expectedSig = crypto
      .createHmac('sha256', SECRET_KEY)
      .update(base64Payload)
      .digest('base64url');

    if (signature !== expectedSig) return null;

    const json = Buffer.from(base64Payload, 'base64url').toString('utf-8');
    const data = JSON.parse(json);

    if (data.exp && Date.now() > data.exp) {
      return null; // Kadaluarsa
    }

    return {
      id_pengguna: data.id_pengguna,
      email: data.email,
      nama_pengguna: data.nama_pengguna,
      nama_toko: data.nama_toko,
      ambang_waspada: data.ambang_waspada ?? 30,
      ambang_mendesak: data.ambang_mendesak ?? 7,
    };
  } catch {
    return null;
  }
}

/**
 * Ambil sesi saat ini dari cookie (untuk Server Components & Route Handlers)
 */
export async function getSession(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Ambil inisial avatar dari nama_pengguna (Fitur 6: 2 huruf pertama, misal "Bu Siti" -> "BS")
 */
export function getAvatarInitials(name: string): string {
  if (!name) return 'ST';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}
