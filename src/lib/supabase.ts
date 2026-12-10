import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function isValidHttpUrl(value: string): boolean {
  if (!value || value === 'MY_SUPABASE_URL') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured =
  isValidHttpUrl(rawUrl) &&
  Boolean(rawAnonKey) &&
  rawAnonKey !== 'MY_SUPABASE_ANON_KEY';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function mapSupabaseAuthError(message: string, code?: string): string {
  const lower = message.toLowerCase();
  const normalizedCode = (code ?? '').toLowerCase();

  if (
    normalizedCode === 'invalid_credentials' ||
    lower.includes('invalid login credentials')
  ) {
    return 'Email atau kata sandi tidak sesuai (atau akun baru belum selesai verifikasi email).';
  }
  if (
    normalizedCode === 'email_not_confirmed' ||
    lower.includes('email not confirmed')
  ) {
    return 'Email belum dikonfirmasi. Klik tautan verifikasi di inbox/spam email Anda, atau nonaktifkan "Confirm email" di Supabase Dashboard.';
  }
  if (
    normalizedCode === 'user_already_exists' ||
    lower.includes('user already registered')
  ) {
    return 'Email ini sudah terdaftar. Silakan masuk menggunakan tab Masuk.';
  }
  if (
    normalizedCode === 'weak_password' ||
    lower.includes('password should be at least')
  ) {
    return 'Kata sandi harus terdiri dari minimal 6 karakter.';
  }
  if (
    normalizedCode === 'over_email_send_rate_limit' ||
    lower.includes('rate limit')
  ) {
    return 'Batas pengiriman email Supabase tercapai. Tunggu beberapa saat atau nonaktifkan "Confirm email" di Supabase Dashboard -> Authentication -> Providers -> Email.';
  }
  if (
    normalizedCode === 'signup_disabled' ||
    lower.includes('signups not allowed')
  ) {
    return 'Pendaftaran akun baru sedang dinonaktifkan di pengaturan Authentication Supabase.';
  }
  if (
    normalizedCode === 'email_address_invalid' ||
    lower.includes('unable to validate email') ||
    lower.includes('is invalid')
  ) {
    return 'Format atau domain alamat email ditolak oleh Supabase. Gunakan alamat email aktif yang valid.';
  }
  if (lower.includes('invalid api key')) {
    return 'Kunci Supabase (VITE_SUPABASE_ANON_KEY) tidak valid.';
  }
  return message
    ? `Autentikasi gagal: ${message}`
    : 'Gagal memproses autentikasi. Periksa kembali data Anda dan koneksi internet.';
}
