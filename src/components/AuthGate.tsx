import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  HardDrive,
  Lock,
  Mail,
  Send,
  User,
} from 'lucide-react';
import {
  isSupabaseConfigured,
  mapSupabaseAuthError,
  supabase,
} from '../lib/supabase';

type AuthMode = 'login' | 'register';

export const AuthGate: React.FC = () => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [showResendVerification, setShowResendVerification] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
    setShowResendVerification(false);
  };

  const getEmailRedirectUrl = () => {
    if (typeof window === 'undefined') return undefined;
    return window.location.origin;
  };

  const handleResendVerification = async () => {
    if (!supabase || !isSupabaseConfigured) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Masukkan alamat email Anda terlebih dahulu untuk mengirim ulang verifikasi.');
      return;
    }

    setResending(true);
    setErrorMsg(null);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: getEmailRedirectUrl(),
        },
      });
      if (error) {
        setErrorMsg(mapSupabaseAuthError(error.message, error.code));
      } else {
        setInfoMsg(
          `Tautan verifikasi baru dikirim ke ${cleanEmail}. Periksa kotak masuk atau folder Spam.`
        );
      }
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan saat mengirim ulang verifikasi.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setShowResendVerification(false);

    if (!supabase || !isSupabaseConfigured) {
      setErrorMsg(
        'Konfigurasi Supabase belum tersedia. Tambahkan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY pada menu Secrets.'
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (mode === 'register' && cleanName.length < 2) {
      setErrorMsg('Nama lengkap minimal terdiri dari 2 karakter.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          const isUnconfirmed =
            error.code === 'email_not_confirmed' ||
            error.message.toLowerCase().includes('email not confirmed');
          if (isUnconfirmed) {
            setShowResendVerification(true);
          }
          setErrorMsg(mapSupabaseAuthError(error.message, error.code));
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: getEmailRedirectUrl(),
            data: {
              full_name: cleanName,
            },
          },
        });
        if (error) {
          setErrorMsg(mapSupabaseAuthError(error.message, error.code));
        } else if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          setErrorMsg(
            'Email ini sudah terdaftar. Silakan masuk melalui tab Masuk atau kirim ulang email verifikasi jika akun belum dikonfirmasi.'
          );
          setShowResendVerification(true);
          setMode('login');
        } else if (data.user && !data.session) {
          setInfoMsg(
            'Akun dibuat dan menunggu verifikasi email. Klik tautan pada email Anda (cek juga folder Spam), atau nonaktifkan "Confirm email" di Supabase Dashboard -> Authentication -> Providers -> Email agar bisa langsung masuk.'
          );
          setShowResendVerification(true);
          setMode('login');
          setPassword('');
        }
      }
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan saat menghubungi Supabase.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] lg:flex-row">
      {/* Left Institutional Panel (Midnight Slate) */}
      <div className="flex flex-col justify-between bg-[#0F172A] px-6 py-8 text-slate-200 lg:w-[440px] lg:shrink-0 lg:px-10 lg:py-12">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display block text-lg font-bold tracking-tight text-white">
              EduBucket
            </span>
            <span className="block text-xs text-slate-400">
              Cloud Object Storage Institusi
            </span>
          </div>
        </div>

        <div className="my-8 space-y-4 lg:my-0">
          <h1 className="font-display text-2xl font-bold leading-snug text-white [text-wrap:balance] sm:text-3xl">
            Penyimpanan Dokumen Akademik Terpusat
          </h1>
          <p className="text-sm leading-relaxed text-slate-400">
            Kelola bucket akademik, struktur folder bertingkat, pratinjau dokumen multi-format, dan pencarian lintas direktori dengan autentikasi Supabase.
          </p>
          <div className="space-y-2 border-t border-slate-800 pt-5 text-xs text-slate-300">
            <div>01. Manajemen Bucket & Kebijakan Akses</div>
            <div>02. Struktur Folder Akademik & Breadcrumb</div>
            <div>03. Visualisasi Grid Thumbnail & Peta Struktur</div>
          </div>
        </div>

        <div className="text-[11px] text-slate-500">
          Program Studi Sistem Informasi S-1 · Fakultas Ilmu Komputer · Universitas Pamulang
        </div>
      </div>

      {/* Right Login / Register Form Panel */}
      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-xl font-bold text-slate-900">
              {mode === 'login' ? 'Masuk ke Konsol' : 'Buat Akun Baru'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {mode === 'login'
                ? 'Gunakan akun Supabase Anda untuk mengakses ruang kerja bucket.'
                : 'Daftarkan email akademik atau admin Anda melalui Supabase Auth.'}
            </p>
          </div>

          {/* Segmented Mode Switcher */}
          <div
            className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Konfigurasi Supabase Diperlukan</p>
                <p className="mt-1 leading-relaxed text-amber-800">
                  Tambahkan <span className="font-mono font-semibold">VITE_SUPABASE_URL</span> dan{' '}
                  <span className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</span> pada panel{' '}
                  <strong>Settings → Secrets</strong> di AI Studio, lalu muat ulang aplikasi.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{infoMsg}</span>
            </div>
          )}

          {showResendVerification && isSupabaseConfigured && (
            <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-[#1D4ED8]">
              <span>Belum menerima tautan verifikasi?</span>
              <button
                type="button"
                disabled={resending}
                onClick={() => void handleResendVerification()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#2563EB] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3 w-3" />
                <span>{resending ? 'Mengirim...' : 'Kirim Ulang'}</span>
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-medium text-slate-700"
                >
                  Nama Lengkap
                </label>
                <div className="relative mt-1.5">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Roni Prakoso"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-slate-700"
              >
                Alamat Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@universitas.ac.id"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-700"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? 'Sembunyikan kata sandi'
                      : 'Tampilkan kata sandi'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              className="w-full rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk'
                  : 'Daftar Akun'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
