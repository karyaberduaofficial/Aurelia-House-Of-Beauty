import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Flower2,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useAuth, validatePasswordStrength } from '../../store/AuthContext';
import type { UserRole } from '../../types/domain';
import { getHomeRouteForRole } from '../../utils/security';
import { ModalDialog } from '../../components/ui/ModalDialog';

interface RoleConfig {
  role: UserRole;
  title: string;
  subtitle: string;
  badge: string;
  mfaRequired: boolean;
  allowSelfRegister: boolean;
  registerHint: string;
}

const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  customer: {
    role: 'customer',
    title: 'Masuk Portal Pelanggan',
    subtitle: 'Akses booking aktif, QR Check-in, invoice resmi, membership, loyalty point, dan profil Anda.',
    badge: 'AKSES PELANGGAN',
    mfaRequired: false,
    allowSelfRegister: true,
    registerHint: 'Pelanggan baru dapat mendaftar akun mandiri dan langsung menggunakan akun untuk booking.',
  },
  staff: {
    role: 'staff',
    title: 'Masuk Portal Staf Layanan',
    subtitle: 'Lihat jadwal penugasan pribadi, catatan konsultasi, aftercare, kompetensi, dan profil staf.',
    badge: 'AKSES STAF',
    mfaRequired: false,
    allowSelfRegister: true,
    registerHint: 'Pendaftaran akun staf baru akan menunggu verifikasi dan persetujuan Admin atau Owner sebelum aktif.',
  },
  admin: {
    role: 'admin',
    title: 'Masuk Panel Admin Operasional',
    subtitle: 'Kelola kalender terpadu, antrean, penugasan staf, POS, invoice, laporan Excel, dan stok.',
    badge: 'MANAJEMEN · MFA WAJIB',
    mfaRequired: true,
    allowSelfRegister: false,
    registerHint: 'Pendaftaran Admin tidak dibuka untuk publik. Akun Admin hanya dapat dibuat atau disetujui oleh Owner.',
  },
  owner: {
    role: 'owner',
    title: 'Masuk Konsol Eksekutif Owner',
    subtitle: 'Pantau P&L, membership & reward, integrasi Google, akun Admin/Staf, Go-Live, dan audit log.',
    badge: 'EKSEKUTIF OWNER · MFA WAJIB',
    mfaRequired: true,
    allowSelfRegister: false,
    registerHint: 'Akun Owner diprovisioning secara aman dengan verifikasi MFA dan tidak menyediakan pendaftaran publik.',
  },
};

const SPECIALTY_OPTIONS = [
  'Hair Styling',
  'Hair Coloring',
  'Nail Care & Gel Art',
  'Facial Cosmetics',
  'Lash & Brow',
  'Wellness Massage',
];

export function RoleLoginPage({ role }: { role: UserRole }) {
  const config = ROLE_CONFIGS[role];
  const { login, demoLogin, registerCustomer, registerStaff, requestPasswordReset, completePasswordReset, isLoading } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [accessType, setAccessType] = useState<'account' | 'demo'>('account');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | null>(null);

  // Login fields — strictly empty by default so browser password manager autofills securely per user
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Registration fields (Customer & Staff)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPosition, setRegPosition] = useState('Hair Stylist');
  const [regSpecialties, setRegSpecialties] = useState<string[]>(['Hair Styling']);
  const [regExp, setRegExp] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot Password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPw, setForgotNewPw] = useState('');
  const [forgotFeedback, setForgotFeedback] = useState<string | null>(null);

  const pwStrength = validatePasswordStrength(regPassword);
  const resetPwStrength = validatePasswordStrength(forgotNewPw);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const res = await login({
      role,
      email,
      password,
      mfaCode: config.mfaRequired ? mfaCode : undefined,
      rememberMe,
    });
    if (!res.ok) {
      setError(res.error ?? 'Gagal masuk. Periksa kembali kredensial Anda.');
      return;
    }
    const target =
      fromPath && fromPath.startsWith(getHomeRouteForRole(role)) ? fromPath : getHomeRouteForRole(role);
    navigate(target, { replace: true });
  };

  const handleDemoLogin = async (demoRole: UserRole) => {
    setError(null);
    setSuccessMsg(null);
    setDemoLoadingRole(demoRole);
    const res = await demoLogin(demoRole);
    setDemoLoadingRole(null);
    if (!res.ok) {
      setError(res.error ?? 'Sesi demo gagal dimulai.');
      return;
    }
    navigate(getHomeRouteForRole(demoRole), { replace: true });
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (role === 'customer') {
      const res = await registerCustomer({
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        address: regAddress,
        password: regPassword,
      });
      if (!res.ok) {
        setError(res.error ?? 'Pendaftaran pelanggan gagal.');
        return;
      }
      setSuccessMsg('Pendaftaran berhasil! Akun pelanggan Anda sudah aktif — silakan masuk di bawah ini.');
      setEmail(regEmail);
      setPassword('');
      setMode('login');
      return;
    }

    if (role === 'staff') {
      if (regSpecialties.length === 0) {
        setError('Pilih minimal satu kompetensi treatment.');
        return;
      }
      const res = await registerStaff({
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        position: regPosition,
        specialties: regSpecialties,
        password: regPassword,
        experienceNote: regExp,
      });
      if (!res.ok) {
        setError(res.error ?? 'Pendaftaran staf gagal.');
        return;
      }
      setSuccessMsg(
        res.message ??
          'Pendaftaran staf berhasil dikirim dan menunggu persetujuan Admin atau Owner sebelum akses diaktifkan.'
      );
      setMode('login');
    }
  };

  const handleRequestForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await requestPasswordReset(forgotEmail);
    setForgotFeedback(
      res.resetCodePreview
        ? `${res.message} (Kode verifikasi pemulihan sesi ini: ${res.resetCodePreview})`
        : res.message
    );
    setForgotStep(2);
  };

  const handleCompleteForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await completePasswordReset(forgotEmail, forgotCode, forgotNewPw);
    if (!res.ok) {
      setForgotFeedback(res.error ?? 'Gagal mengatur ulang kata sandi.');
      return;
    }
    setForgotOpen(false);
    setForgotStep(1);
    setForgotCode('');
    setForgotNewPw('');
    setSuccessMsg('Kata sandi berhasil diperbarui. Silakan masuk menggunakan kata sandi baru Anda.');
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
          {/* Left Role Switcher & Access Governance Info */}
          <div className="flex flex-col justify-between bg-[#F5EFE9] p-7 md:col-span-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8C9CE] bg-[#F7ECEE] px-3 py-1 text-[10.5px] font-bold tracking-wider text-[#9A5562]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {config.badge}
              </span>
              <h1 className="font-editorial mt-4 text-3xl leading-tight font-semibold text-[#463735]">
                {mode === 'register' && config.allowSelfRegister
                  ? role === 'customer'
                    ? 'Daftar Akun Pelanggan'
                    : 'Pendaftaran Akun Staf'
                  : config.title}
              </h1>
              <p className="mt-2.5 text-xs leading-relaxed text-[#6B5A57]">{config.subtitle}</p>
              <p className="mt-4 rounded-xl border border-[#E8DFD7] bg-white/80 p-3 text-[11px] leading-relaxed text-[#6B5A57]">
                {config.registerHint}
              </p>
            </div>

            <div className="mt-8 border-t border-[#E8DFD7] pt-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#7C6B68] uppercase">
                Pilih Role Autentikasi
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
                      setMode('login');
                      setEmail('');
                      setPassword('');
                      setMfaCode('');
                      setError(null);
                      setSuccessMsg(null);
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

          {/* Right Form Container */}
          <div className="p-7 md:col-span-7 md:p-9">
            {/* Primary Auth Mode Switcher: Login Akun vs Masuk sebagai Demo */}
            <div className="mb-5 grid grid-cols-2 rounded-2xl border border-[#E8DFD7] bg-[#F5EFE9] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAccessType('account');
                  setError(null);
                }}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl transition-all ${
                  accessType === 'account' ? 'bg-white text-[#463735] shadow-xs' : 'text-[#7C6B68] hover:text-[#463735]'
                }`}
              >
                <Lock className="h-3.5 w-3.5 text-[#B97883]" />
                Login Menggunakan Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccessType('demo');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl transition-all ${
                  accessType === 'demo' ? 'bg-[#463735] text-white shadow-xs' : 'text-[#7C6B68] hover:text-[#463735]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C9AE83]" />
                Masuk sebagai Demo
              </button>
            </div>

            {accessType === 'demo' ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#E9D9BD] bg-[#FBF5EA] p-4 text-xs leading-relaxed text-[#5C4530]">
                  <p className="font-bold text-[#463735]">Akses Demo Instan Terisolasi (Tanpa Input Email/Password)</p>
                  <p className="mt-1">
                    Pilih peran di bawah untuk mencoba seluruh fitur dashboard menggunakan akun demo khusus yang
                    terpisah dari data produksi (masa berlaku sesi 60 menit, perubahan konfigurasi produksi dibatasi).
                  </p>
                </div>

                {error && (
                  <div role="alert" className="rounded-xl border border-[#F0CFD4] bg-[#FBEFEF] px-3.5 py-2.5 text-xs font-medium text-[#A83A4A]">
                    {error}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        key: 'owner' as UserRole,
                        title: 'Demo Owner',
                        desc: 'BI Keuangan, PDF bertanda tangan, Excel 5-Sheet, Membership & Audit Log.',
                        accent: 'border-[#C9AE83] bg-[#FBF7F0]',
                      },
                      {
                        key: 'admin' as UserRole,
                        title: 'Demo Admin',
                        desc: 'Kalender terpadu, Live Camera QR Scanner Check-in, POS & Verifikasi Bayar.',
                        accent: 'border-[#E8C9CE] bg-[#FCF7F8]',
                      },
                      {
                        key: 'staff' as UserRole,
                        title: 'Demo Staf',
                        desc: 'Jadwal penugasan pribadi, catatan treatment, aftercare & Q&A.',
                        accent: 'border-[#E8DFD7] bg-[#FAF8F6]',
                      },
                      {
                        key: 'customer' as UserRole,
                        title: 'Demo Customer',
                        desc: 'Booking aktif, QR Check-in real-time, Invoice PDF & Loyalty Point.',
                        accent: 'border-[#C9E6D6] bg-[#F4FAF6]',
                      },
                    ]
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      disabled={demoLoadingRole !== null}
                      onClick={() => void handleDemoLogin(item.key)}
                      className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#B97883] hover:shadow-sm disabled:opacity-60 ${item.accent}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#463735]">{item.title}</span>
                          <ArrowRight className="h-4 w-4 text-[#B97883] transition-transform group-hover:translate-x-0.5" />
                        </div>
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#6B5A57]">{item.desc}</p>
                      </div>
                      <p className="mt-3 text-[11px] font-semibold text-[#9A5562]">
                        {demoLoadingRole === item.key ? 'Mengautentikasi Sesi Demo...' : 'Masuk Instan →'}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
            {config.allowSelfRegister && (
              <div className="mb-5 grid grid-cols-2 rounded-xl border border-[#EFE6DC] bg-[#FAF7F4] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`min-h-[38px] rounded-lg transition-colors ${
                    mode === 'login' ? 'bg-white text-[#463735] shadow-xs' : 'text-[#7C6B68]'
                  }`}
                >
                  Masuk Akun
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg transition-colors ${
                    mode === 'register' ? 'bg-white text-[#463735] shadow-xs' : 'text-[#7C6B68]'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {role === 'customer' ? 'Daftar Baru' : 'Daftar Staf'}
                </button>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2 rounded-xl border border-[#C9E6D6] bg-[#ECF6F0] px-3.5 py-2.5 text-xs font-medium text-[#2B6F4E]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {mode === 'login' || !config.allowSelfRegister ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-[#463735]">
                    Alamat Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="next"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="nama@email.com"
                    className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm text-[#463735]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="current-password" className="block text-xs font-semibold text-[#463735]">
                      Kata Sandi
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(email);
                        setForgotStep(1);
                        setForgotFeedback(null);
                        setForgotOpen(true);
                      }}
                      className="text-[11px] font-semibold text-[#B97883] hover:underline"
                    >
                      Lupa kata sandi?
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <input
                      id="current-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      enterKeyHint={config.mfaRequired ? 'next' : 'done'}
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
                    <label htmlFor="mfa-code" className="flex items-center gap-1.5 text-xs font-semibold text-[#463735]">
                      <KeyRound className="h-3.5 w-3.5 text-[#B97883]" />
                      Kode Verifikasi 2 Faktor (MFA · 6 Digit)
                    </label>
                    <input
                      id="mfa-code"
                      name="one-time-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      enterKeyHint="done"
                      pattern="\d{6}"
                      maxLength={6}
                      required
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Masukkan 6 digit kode MFA"
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E8DFD7] px-3.5 font-mono text-sm tracking-[0.2em] text-[#463735]"
                    />
                  </div>
                )}

                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#6B5A57]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 accent-[#B97883]"
                  />
                  <span>Ingat sesi saya di perangkat pribadi ini (maks. 7 hari)</span>
                </label>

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
                  {isLoading
                    ? 'Memverifikasi Sesi...'
                    : `Masuk sebagai ${role === 'customer' ? 'Pelanggan' : role === 'staff' ? 'Staf' : role === 'admin' ? 'Admin' : 'Owner'}`}
                </button>

                <p className="text-[11px] leading-relaxed text-[#7C6B68]">
                  Formulir ini mendukung pengelola kata sandi &amp; autofill aman bawaan browser untuk kredensial
                  masing-masing pengguna.
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div>
                  <label htmlFor="reg-fullname" className="block text-xs font-semibold text-[#463735]">
                    Nama Lengkap
                  </label>
                  <input
                    id="reg-fullname"
                    name="fullname"
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Contoh: Dinda Maharani"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-semibold text-[#463735]">
                      Alamat Email
                    </label>
                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      spellCheck={false}
                      enterKeyHint="next"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#463735]">
                      Nomor WhatsApp
                    </label>
                    <input
                      id="reg-phone"
                      name="tel"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="0812-xxxx-xxxx"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm"
                    />
                  </div>
                </div>

                {role === 'customer' ? (
                  <div>
                    <label htmlFor="reg-address" className="block text-xs font-semibold text-[#463735]">
                      Alamat (Opsional)
                    </label>
                    <input
                      id="reg-address"
                      name="street-address"
                      type="text"
                      autoComplete="street-address"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder="Kota / wilayah tempat tinggal"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm"
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label htmlFor="reg-pos" className="block text-xs font-semibold text-[#463735]">
                        Posisi / Jabatan Layanan
                      </label>
                      <input
                        id="reg-pos"
                        type="text"
                        required
                        value={regPosition}
                        onChange={(e) => setRegPosition(e.target.value)}
                        placeholder="Contoh: Facial Therapist / Nail Artist"
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-sm"
                      />
                    </div>
                    <fieldset>
                      <legend className="text-xs font-semibold text-[#463735]">Kompetensi Treatment</legend>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {SPECIALTY_OPTIONS.map((sp) => {
                          const active = regSpecialties.includes(sp);
                          return (
                            <button
                              key={sp}
                              type="button"
                              onClick={() =>
                                setRegSpecialties((prev) =>
                                  prev.includes(sp) ? prev.filter((x) => x !== sp) : [...prev, sp]
                                )
                              }
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                                active
                                  ? 'border-[#B97883] bg-[#F7ECEE] text-[#9A5562]'
                                  : 'border-[#E8DFD7] bg-white text-[#6B5A57]'
                              }`}
                            >
                              {active ? '✓ ' : '+ '}
                              {sp}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                    <div>
                      <label htmlFor="reg-exp" className="block text-xs font-semibold text-[#463735]">
                        Ringkasan Pengalaman &amp; Pelatihan
                      </label>
                      <input
                        id="reg-exp"
                        type="text"
                        value={regExp}
                        onChange={(e) => setRegExp(e.target.value)}
                        placeholder="Pengalaman singkat bidang perawatan non-medis"
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3.5 text-xs"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="new-password" className="block text-xs font-semibold text-[#463735]">
                    Buat Kata Sandi
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="new-password"
                      name="new-password"
                      type={showRegPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      enterKeyHint="done"
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimal 8 karakter (huruf besar, kecil & angka)"
                      className="min-h-[44px] w-full rounded-xl border border-[#E8DFD7] pr-11 pl-3.5 text-sm"
                    />
                    <button
                      type="button"
                      aria-label={showRegPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      onClick={() => setShowRegPassword((v) => !v)}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#7C6B68]"
                    >
                      {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {regPassword.length > 0 && (
                    <div className="mt-1.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE6DC]">
                        <div
                          className={`h-full transition-all ${
                            pwStrength.score <= 2
                              ? 'bg-[#D96B6B]'
                              : pwStrength.score === 3
                                ? 'bg-[#D99B4E]'
                                : 'bg-[#2F7D57]'
                          }`}
                          style={{ width: `${(pwStrength.score / 5) * 100}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[10.5px] text-[#7C6B68]">
                        Kekuatan: <strong>{pwStrength.label}</strong> — {pwStrength.hint}
                      </p>
                    </div>
                  )}
                </div>

                {error && (
                  <div role="alert" className="rounded-xl border border-[#F0CFD4] bg-[#FBEFEF] px-3.5 py-2.5 text-xs font-medium text-[#A83A4A]">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#B97883] px-5 text-sm font-semibold text-white hover:bg-[#A46570]"
                >
                  <UserPlus className="h-4 w-4" />
                  {role === 'customer' ? 'Buat Akun Pelanggan' : 'Kirim Pendaftaran Staf'}
                </button>
              </form>
            )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Forgot Password Modal */}
      <ModalDialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Pemulihan Kata Sandi"
        subtitle="Atur ulang kata sandi akun Anda secara aman"
        maxWidthClass="max-w-md"
      >
        {forgotStep === 1 ? (
          <form onSubmit={handleRequestForgot} className="space-y-3 text-xs">
            <div>
              <label htmlFor="fp-email" className="block font-semibold text-[#463735]">
                Email Terdaftar
              </label>
              <input
                id="fp-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="nama@email.com"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] w-full rounded-xl bg-[#B97883] font-semibold text-white hover:bg-[#A46570]"
            >
              Minta Kode Pemulihan
            </button>
          </form>
        ) : (
          <form onSubmit={handleCompleteForgot} className="space-y-3 text-xs">
            {forgotFeedback && (
              <div className="rounded-xl border border-[#E8C9CE] bg-[#F7ECEE] p-3 text-[#463735]">
                {forgotFeedback}
              </div>
            )}
            <div>
              <label htmlFor="fp-code" className="block font-semibold text-[#463735]">
                Kode Pemulihan (6 Digit)
              </label>
              <input
                id="fp-code"
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                value={forgotCode}
                onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="fp-newpw" className="block font-semibold text-[#463735]">
                Kata Sandi Baru
              </label>
              <input
                id="fp-newpw"
                type="password"
                autoComplete="new-password"
                required
                value={forgotNewPw}
                onChange={(e) => setForgotNewPw(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
              />
              <p className="mt-1 text-[10.5px] text-[#7C6B68]">
                {resetPwStrength.label} — {resetPwStrength.hint}
              </p>
            </div>
            <button
              type="submit"
              className="min-h-[42px] w-full rounded-xl bg-[#B97883] font-semibold text-white hover:bg-[#A46570]"
            >
              Simpan Kata Sandi Baru
            </button>
          </form>
        )}
      </ModalDialog>
    </div>
  );
}
