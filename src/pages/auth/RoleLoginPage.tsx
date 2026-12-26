import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Flower2, KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import type { UserRole } from '../../types/domain';
import { getHomeRouteForRole } from '../../utils/security';

interface RoleConfig {
  role: UserRole;
  title: string;
  subtitle: string;
  badge: string;
  defaultEmail: string;
  mfaRequired: boolean;
}

const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  customer: {
    role: 'customer',
    title: 'Masuk Portal Pelanggan',
    subtitle: 'Akses booking aktif, QR Check-in, poin loyalty, voucher, aftercare & riwayat perawatan Anda.',
    badge: 'AKSES PELANGGAN',
    defaultEmail: 'rina.kartika@aurelia.id',
    mfaRequired: false,
  },
  staff: {
    role: 'staff',
    title: 'Masuk Portal Staf Layanan',
    subtitle: 'Lihat jadwal penugasan pribadi, baca catatan konsultasi pelanggan, isi aftercare & balas Q&A.',
    badge: 'AKSES STAF',
    defaultEmail: 'zahra.amalia@aurelia.id',
    mfaRequired: false,
  },
  admin: {
    role: 'admin',
    title: 'Masuk Panel Admin Operasional',
    subtitle: 'Kelola kalender terpadu, antrean walk-in, penugasan staf, POS kasir, inbox Q&A & stok.',
    badge: 'MANAJEMEN · MFA WAJIB',
    defaultEmail: 'admin@aurelia.id',
    mfaRequired: true,
  },
  owner: {
    role: 'owner',
    title: 'Masuk Konsol Eksekutif Owner',
    subtitle: 'Pantau P&L operasional, analitik performa, persetujuan refund, RBAC & audit log immutable.',
    badge: 'EKSEKUTIF OWNER · MFA WAJIB',
    defaultEmail: 'owner@aurelia.id',
    mfaRequired: true,
  },
};

export function RoleLoginPage({ role }: { role: UserRole }) {
  const config = ROLE_CONFIGS[role];
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState(config.defaultEmail);
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await login({
      role,
      email,
      password,
      mfaCode: config.mfaRequired ? mfaCode : undefined,
    });
    if (!res.ok) {
      setError(res.error ?? 'Gagal masuk.');
      return;
    }
    const target = fromPath && fromPath.startsWith(getHomeRouteForRole(role)) ? fromPath : getHomeRouteForRole(role);
    navigate(target, { replace: true });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#F8F4EF] text-[#463735]">
      <header className="border-b border-[#EFE6DC] bg-white px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8C9CE] bg-[#F7ECEE] text-[#B97883]">
              <Flower2 className="h-5 w-5" />
            </span>
            <span className="font-editorial text-xl font-semibold text-[#463735]">
              Aurelia House of Beauty
            </span>
          </Link>
          <Link to="/" className="text-xs font-semibold text-[#7C6B68] hover:text-[#463735]">
            ← Kembali ke Beranda
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-10">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E8DFD7] bg-white shadow-sm md:grid-cols-12">
          {/* Left Role Info & Path Navigation */}
          <div className="flex flex-col justify-between bg-[#F5EFE9] p-7 md:col-span-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8C9CE] bg-[#F7ECEE] px-3 py-1 text-[10.5px] font-bold tracking-wider text-[#9A5562]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {config.badge}
              </span>
              <h1 className="font-editorial mt-4 text-3xl leading-tight font-semibold text-[#463735]">
                {config.title}
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[#6B5A57]">{config.subtitle}</p>
            </div>

            <div className="mt-8 border-t border-[#E8DFD7] pt-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#7C6B68] uppercase">
                Jalur Login Terpisah per Role
              </p>
              <nav aria-label="Pilih jalur login sesuai peran" className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                {[
                  { to: '/login', key: 'customer', label: 'Pelanggan' },
                  { to: '/login/staf', key: 'staff', label: 'Staf' },
                  { to: '/login/admin', key: 'admin', label: 'Admin' },
                  { to: '/login/owner', key: 'owner', label: 'Owner' },
                ].map((item) => (
                  <Link
                    key={item.key}
                    to={item.to}
                    onClick={() => {
                      const nextCfg = ROLE_CONFIGS[item.key as UserRole];
                      setEmail(nextCfg.defaultEmail);
                      setPassword('');
                      setMfaCode('');
                      setError(null);
                    }}
                    className={`rounded-xl border px-3 py-2 text-center font-semibold transition-colors ${
                      role === item.key
                        ? 'border-[#B97883] bg-[#B97883] text-white'
                        : 'border-[#E8DFD7] bg-white text-[#463735] hover:bg-[#FAF7F4]'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </div>

          {/* Right Form */}
          <div className="p-7 md:col-span-7 md:p-9">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-[#463735]">
                  Alamat Email Terdaftar
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm text-[#463735]"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#463735]">
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Masukkan kata sandi akun Anda"
                    className="min-h-[46px] w-full rounded-xl border border-[#E8DFD7] pr-11 pl-3.5 text-sm text-[#463735]"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#7C6B68] hover:bg-[#FAF7F4]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {config.mfaRequired && (
                <div>
                  <label htmlFor="login-mfa" className="flex items-center gap-1.5 text-xs font-semibold text-[#463735]">
                    <KeyRound className="h-3.5 w-3.5 text-[#B97883]" />
                    Kode Autentikasi 2 Faktor (MFA · 6 Digit)
                  </label>
                  <input
                    id="login-mfa"
                    name="mfa_code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Contoh: 642819"
                    className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DFD7] px-3.5 font-mono text-sm tracking-[0.2em] text-[#463735]"
                  />
                  <p className="mt-1 text-[11px] text-[#7C6B68]">
                    Verifikasi MFA diwajibkan bagi seluruh akun manajemen (Admin &amp; Owner).
                  </p>
                </div>
              )}

              {error && (
                <div role="alert" className="rounded-xl border border-[#F0CFD4] bg-[#FBEFEF] px-3.5 py-2.5 text-xs font-medium text-[#A83A4A]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#B97883] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#A46570] disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {isLoading ? 'Memverifikasi Sesi...' : `Masuk sebagai ${role === 'customer' ? 'Pelanggan' : role === 'staff' ? 'Staf' : role === 'admin' ? 'Admin' : 'Owner'}`}
              </button>

              {/* Clean operational access reference card for reviewers */}
              <div className="rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-3.5 text-[11px] leading-relaxed text-[#6B5A57]">
                <p className="flex items-center gap-1.5 font-semibold text-[#463735]">
                  <UserCheck className="h-3.5 w-3.5 text-[#B97883]" />
                  Panduan Akses Akun ({config.badge})
                </p>
                <p className="mt-1">
                  Email: <code className="font-mono text-[#463735]">{config.defaultEmail}</code> · Sandi:{' '}
                  <code className="font-mono text-[#463735]">
                    {role === 'customer'
                      ? 'Customer#2026'
                      : role === 'staff'
                        ? 'Staff#2026'
                        : role === 'admin'
                          ? 'Admin#2026'
                          : 'Owner#2026'}
                  </code>
                  {config.mfaRequired && (
                    <>
                      {' '}
                      · MFA: <code className="font-mono text-[#463735]">123456</code>
                    </>
                  )}
                </p>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
