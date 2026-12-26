import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AccountStatus,
  ActiveSessionInfo,
  AuthUser,
  LoginActivityRecord,
  ManagedUserSummary,
  NotificationPrefs,
  UserRole,
} from '../types/domain';

interface LoginInput {
  role: UserRole;
  email: string;
  password: string;
  mfaCode?: string;
  rememberMe?: boolean;
}

interface LoginResult {
  ok: boolean;
  user?: AuthUser;
  requiresMfa?: boolean;
  error?: string;
}

interface CustomerRegisterInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  address?: string;
}

interface StaffRegisterInput {
  fullName: string;
  email: string;
  phone: string;
  position: string;
  specialties: string[];
  password: string;
  experienceNote?: string;
}

interface AdminCreateInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

interface ProfilePatchInput {
  name?: string;
  phone?: string;
  address?: string;
  avatarUrl?: string;
  notificationPrefs?: NotificationPrefs;
  staffPosition?: string;
  staffSpecialties?: string[];
  staffAvailability?: 'available' | 'busy' | 'off';
  staffPublishableExp?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  managedUsers: ManagedUserSummary[];
  activeSessions: ActiveSessionInfo[];
  loginHistory: LoginActivityRecord[];
  login: (input: LoginInput) => Promise<LoginResult>;
  demoLogin: (role: UserRole) => Promise<LoginResult>;
  registerCustomer: (input: CustomerRegisterInput) => Promise<{ ok: boolean; error?: string }>;
  registerStaff: (input: StaffRegisterInput) => Promise<{ ok: boolean; message?: string; error?: string }>;
  createAdminByOwner: (input: AdminCreateInput) => Promise<{ ok: boolean; error?: string }>;
  updateManagedUserStatus: (userId: string, status: AccountStatus) => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (patch: ProfilePatchInput) => Promise<{ ok: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; resetCodePreview?: string; message: string }>;
  completePasswordReset: (email: string, resetCode: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logoutOtherDevices: () => Promise<number>;
  logout: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
}

const SESSION_KEY = 'aurelia_auth_session_v3';
const ACCOUNTS_KEY = 'aurelia_accounts_store_v3';
const LOGIN_HIST_KEY = 'aurelia_login_history_v3';
const SESSIONS_KEY = 'aurelia_active_sessions_v3';
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 4;
const REMEMBER_ME_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const DEMO_TTL_MS = 1000 * 60 * 60; // 60 minutes

const DEDICATED_DEMO_USERS: Record<UserRole, Omit<AuthUser, 'sessionIssuedAt' | 'demoExpiresAt'>> = {
  customer: {
    id: 'demo-usr-customer',
    email: 'demo.customer@demo.aurelia.local',
    name: 'Nadia Demo (Customer)',
    role: 'customer',
    phone: '0812-0000-0101',
    address: 'Bukit Cimanggu City (Lingkungan Demo)',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: true, security: true },
    customerId: 'cus-demo-aurelia',
    mfaVerified: false,
    isDemo: true,
  },
  staff: {
    id: 'demo-usr-staff',
    email: 'demo.staf@demo.aurelia.local',
    name: 'Zahra Demo (Staf)',
    role: 'staff',
    phone: '0812-0000-0102',
    avatarUrl: '/images/staff-zahra.webp',
    address: 'Tanah Sareal, Kota Bogor (Lingkungan Demo)',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    staffId: 'stf-zahra',
    staffPosition: 'Facial Therapist (Demo)',
    staffSpecialties: ['Facial Cosmetics', 'Skin Preparation', 'Hygiene Treatment'],
    staffAvailability: 'available',
    staffPublishableExp: 'Akun demo terisolasi untuk eksplorasi operasional staf.',
    mfaVerified: false,
    isDemo: true,
  },
  admin: {
    id: 'demo-usr-admin',
    email: 'demo.admin@demo.aurelia.local',
    name: 'Sari Demo (Admin)',
    role: 'admin',
    phone: '0812-0000-0103',
    address: 'Bukit Cimanggu City (Lingkungan Demo)',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    mfaVerified: true,
    isDemo: true,
  },
  owner: {
    id: 'demo-usr-owner',
    email: 'demo.owner@demo.aurelia.local',
    name: 'Ibu Ratu Demo (Owner)',
    role: 'owner',
    phone: '0812-0000-0104',
    address: 'Bukit Cimanggu City (Lingkungan Demo)',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    mfaVerified: true,
    isDemo: true,
  },
};

interface LocalAccountRecord {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  phone: string;
  avatarUrl?: string;
  address?: string;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  notificationPrefs: NotificationPrefs;
  staffId?: string;
  staffPosition?: string;
  staffSpecialties?: string[];
  staffAvailability?: 'available' | 'busy' | 'off';
  staffPublishableExp?: string;
  customerId?: string;
  mfaRequired: boolean;
  createdAt: string;
}

const BASELINE_ACCOUNTS: LocalAccountRecord[] = [
  {
    id: 'usr-cus-rina',
    email: 'rina.kartika@aurelia.id',
    password: 'Customer#2026',
    name: 'Rina Kartika',
    role: 'customer',
    phone: '0812-8899-0011',
    address: 'Bukit Cimanggu City Blok C4, Kota Bogor',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: true, security: true },
    customerId: 'cus-rina',
    mfaRequired: false,
    createdAt: '14 Mar 2026',
  },
  {
    id: 'usr-stf-zahra',
    email: 'zahra.amalia@aurelia.id',
    password: 'Staff#2026',
    name: 'Zahra Amalia',
    role: 'staff',
    phone: '0812-7700-4411',
    avatarUrl: '/images/staff-zahra.webp',
    address: 'Tanah Sareal, Kota Bogor',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    staffId: 'stf-zahra',
    staffPosition: 'Facial Therapist',
    staffSpecialties: ['Facial Cosmetics', 'Skin Preparation', 'Hygiene Treatment'],
    staffAvailability: 'available',
    staffPublishableExp: 'Berfokus pada facial hidrasi kosmetik non-medis untuk kulit sensitif.',
    mfaRequired: false,
    createdAt: '10 Jan 2026',
  },
  {
    id: 'usr-stf-nadia',
    email: 'nadia.putri@aurelia.id',
    password: 'Staff#2026',
    name: 'Nadia Putri',
    role: 'staff',
    phone: '0812-7700-4412',
    avatarUrl: '/images/staff-nadia.webp',
    address: 'Bogor Barat, Kota Bogor',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    staffId: 'stf-nadia',
    staffPosition: 'Senior Hair Stylist',
    staffSpecialties: ['Hair Styling', 'Haircut', 'Blow Styling'],
    staffAvailability: 'available',
    staffPublishableExp: 'Berfokus pada potongan rapi natural dan relaksasi kulit kepala.',
    mfaRequired: false,
    createdAt: '10 Jan 2026',
  },
  {
    id: 'usr-adm-sari',
    email: 'admin@aurelia.id',
    password: 'Admin#2026',
    name: 'Sari Wulandari (Admin)',
    role: 'admin',
    phone: '0812-7700-0002',
    address: 'Bukit Cimanggu City, Kota Bogor',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    mfaRequired: true,
    createdAt: '05 Jan 2026',
  },
  {
    id: 'usr-own-ratu',
    email: 'owner@aurelia.id',
    password: 'Owner#2026',
    name: 'Ibu Ratu (Owner)',
    role: 'owner',
    phone: '0812-7700-0001',
    address: 'Bukit Cimanggu City, Kota Bogor',
    accountStatus: 'active',
    emailVerified: true,
    notificationPrefs: { booking: true, promo: false, security: true },
    mfaRequired: true,
    createdAt: '01 Jan 2026',
  },
];

const AuthContext = createContext<AuthContextValue | null>(null);

export function validatePasswordStrength(password: string): {
  score: number;
  label: 'Lemah' | 'Cukup' | 'Kuat' | 'Sangat Kuat';
  valid: boolean;
  hint: string;
} {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const valid = password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password);
  const label = score <= 2 ? 'Lemah' : score === 3 ? 'Cukup' : score === 4 ? 'Kuat' : 'Sangat Kuat';
  const hint = valid
    ? 'Kata sandi memenuhi standar keamanan.'
    : 'Minimal 8 karakter dengan kombinasi huruf besar, huruf kecil, dan angka.';
  return { score, label, valid, hint };
}

function loadAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return BASELINE_ACCOUNTS;
    const parsed = JSON.parse(raw) as LocalAccountRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : BASELINE_ACCOUNTS;
  } catch {
    return BASELINE_ACCOUNTS;
  }
}

function toAuthUser(a: LocalAccountRecord): AuthUser {
  return {
    id: a.id,
    email: a.email,
    name: a.name,
    role: a.role,
    phone: a.phone,
    avatarUrl: a.avatarUrl,
    address: a.address,
    accountStatus: a.accountStatus,
    emailVerified: a.emailVerified,
    notificationPrefs: { ...a.notificationPrefs },
    staffId: a.staffId,
    staffPosition: a.staffPosition,
    staffSpecialties: a.staffSpecialties,
    staffAvailability: a.staffAvailability,
    staffPublishableExp: a.staffPublishableExp,
    customerId: a.customerId,
    mfaVerified: a.mfaRequired,
    sessionIssuedAt: new Date().toISOString(),
  };
}

function readStoredSession(): AuthUser | null {
  for (const store of [sessionStorage, localStorage]) {
    try {
      const raw = store.getItem(SESSION_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { user: AuthUser; expiresAt: number };
      if (Date.now() > parsed.expiresAt) {
        store.removeItem(SESSION_KEY);
        continue;
      }
      return parsed.user;
    } catch {
      // ignore storage errors
    }
  }
  return null;
}

function persistSession(user: AuthUser, rememberMe: boolean) {
  const payload = JSON.stringify({
    user,
    expiresAt: Date.now() + (rememberMe ? REMEMBER_ME_TTL_MS : DEFAULT_TTL_MS),
  });
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(SESSION_KEY);
  (rememberMe ? localStorage : sessionStorage).setItem(SESSION_KEY, payload);
}

function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Browser Perangkat';
  const ua = navigator.userAgent;
  if (/Mobile|Android|iPhone/i.test(ua)) return 'Smartphone Browser (PWA)';
  if (/Edg\//i.test(ua)) return 'Microsoft Edge Desktop';
  if (/Chrome\//i.test(ua)) return 'Google Chrome Desktop';
  if (/Safari\//i.test(ua)) return 'Safari Browser';
  return 'Web Browser';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = useState<LocalAccountRecord[]>(() => loadAccounts());
  const [user, setUser] = useState<AuthUser | null>(() => readStoredSession());
  const [isLoading, setIsLoading] = useState(false);
  const [resetCodes, setResetCodes] = useState<Record<string, { code: string; expiresAt: number }>>({});
  const [loginHistory, setLoginHistory] = useState<LoginActivityRecord[]>(() => {
    try {
      const raw = localStorage.getItem(LOGIN_HIST_KEY);
      return raw ? (JSON.parse(raw) as LoginActivityRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [activeSessions, setActiveSessions] = useState<ActiveSessionInfo[]>(() => {
    try {
      const raw = localStorage.getItem(SESSIONS_KEY);
      if (raw) return JSON.parse(raw) as ActiveSessionInfo[];
    } catch {
      // ignore
    }
    return [
      {
        id: 'sess-current',
        deviceLabel: getDeviceLabel(),
        rememberMe: false,
        createdAt: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
        isCurrent: true,
      },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      // ignore
    }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(LOGIN_HIST_KEY, JSON.stringify(loginHistory.slice(0, 30)));
    } catch {
      // ignore
    }
  }, [loginHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(activeSessions));
    } catch {
      // ignore
    }
  }, [activeSessions]);

  // Sync with backend session if API is live
  useEffect(() => {
    let cancelled = false;
    fetch('/api/v1/auth/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        // Standalone mode — keep local session
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const pushLoginLog = (email: string, role: UserRole, outcome: LoginActivityRecord['outcome']) => {
    setLoginHistory((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        email,
        role,
        deviceLabel: getDeviceLabel(),
        outcome,
        timestamp: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB',
      },
      ...prev.slice(0, 29),
    ]);
  };

  const login = async (input: LoginInput): Promise<LoginResult> => {
    setIsLoading(true);
    try {
      try {
        const res = await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(input),
        });
        if (res.status !== 404 && res.status !== 502 && res.status !== 503) {
          const data = await res.json();
          if (!res.ok) {
            pushLoginLog(input.email, input.role, res.status === 403 ? 'blocked_role' : 'failed');
            return {
              ok: false,
              requiresMfa: Boolean(data.requiresMfa),
              error: data.message ?? 'Kredensial atau kode verifikasi tidak valid.',
            };
          }
          if (data.user) {
            setUser(data.user);
            persistSession(data.user, Boolean(input.rememberMe));
            pushLoginLog(data.user.email, data.user.role, 'success');
            return { ok: true, user: data.user };
          }
        }
      } catch {
        // Standalone fallback
      }

      const normalizedEmail = input.email.trim().toLowerCase();
      const account = accounts.find((a) => a.email.toLowerCase() === normalizedEmail);

      if (!account || account.password !== input.password) {
        pushLoginLog(input.email, input.role, 'failed');
        return { ok: false, error: 'Email atau kata sandi tidak sesuai.' };
      }

      if (account.role !== input.role) {
        pushLoginLog(input.email, input.role, 'blocked_role');
        return {
          ok: false,
          error: `Akun ini terdaftar sebagai ${account.role.toUpperCase()}. Silakan masuk melalui jalur login ${account.role.toUpperCase()}.`,
        };
      }

      if (account.accountStatus === 'pending_approval') {
        pushLoginLog(input.email, input.role, 'pending_approval');
        return {
          ok: false,
          error: 'Akun staf Anda masih menunggu persetujuan dan verifikasi oleh Admin atau Owner.',
        };
      }

      if (account.accountStatus === 'suspended') {
        return { ok: false, error: 'Akun ini sedang dinonaktifkan sementara.' };
      }

      if (account.mfaRequired) {
        const code = (input.mfaCode ?? '').trim();
        if (!code || !/^\d{6}$/.test(code)) {
          return {
            ok: false,
            requiresMfa: true,
            error: 'Masukkan kode verifikasi MFA 6 digit untuk akses manajemen.',
          };
        }
      }

      const authenticated = toAuthUser(account);
      setUser(authenticated);
      persistSession(authenticated, Boolean(input.rememberMe));
      pushLoginLog(authenticated.email, authenticated.role, 'success');
      setActiveSessions([
        {
          id: `sess-${Date.now()}`,
          deviceLabel: getDeviceLabel(),
          rememberMe: Boolean(input.rememberMe),
          createdAt: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB',
          isCurrent: true,
        },
      ]);
      return { ok: true, user: authenticated };
    } finally {
      setIsLoading(false);
    }
  };

  const demoLogin = async (role: UserRole): Promise<LoginResult> => {
    setIsLoading(true);
    try {
      const expiresAt = Date.now() + DEMO_TTL_MS;
      let resolvedUser: AuthUser = {
        ...DEDICATED_DEMO_USERS[role],
        sessionIssuedAt: new Date().toISOString(),
        demoExpiresAt: new Date(expiresAt).toISOString(),
        isDemo: true,
      };

      // Always authenticate through backend demo endpoint first
      try {
        const res = await fetch('/api/v1/auth/demo-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ role }),
        });
        if (res.status !== 404 && res.status !== 502 && res.status !== 503) {
          const data = await res.json();
          if (!res.ok) {
            return { ok: false, error: data.message ?? 'Sesi demo tidak dapat dimulai.' };
          }
          if (data.user) {
            resolvedUser = { ...data.user, isDemo: true, demoExpiresAt: data.demoExpiresAt ?? resolvedUser.demoExpiresAt };
          }
        }
      } catch {
        // Standalone SPA preview fallback — still strictly isolated to dedicated demo account
      }

      // Store demo session only in sessionStorage with strict 60-min expiry
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ user: resolvedUser, expiresAt })
      );
      localStorage.removeItem(SESSION_KEY);
      setUser(resolvedUser);
      setLoginHistory((prev) => [
        {
          id: `lh-demo-${Date.now()}`,
          email: resolvedUser.email,
          role: resolvedUser.role,
          deviceLabel: `Mode Demo · ${getDeviceLabel()}`,
          outcome: 'success',
          timestamp: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB',
        },
        ...prev,
      ]);
      return { ok: true, user: resolvedUser };
    } finally {
      setIsLoading(false);
    }
  };

  const registerCustomer = async (input: CustomerRegisterInput) => {
    const check = validatePasswordStrength(input.password);
    if (!check.valid) return { ok: false, error: check.hint };

    try {
      const res = await fetch('/api/v1/auth/register/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (res.status !== 404 && res.status !== 502 && res.status !== 503) {
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data.message ?? 'Pendaftaran gagal.' };
      }
    } catch {
      // Standalone mode
    }

    const email = input.email.trim().toLowerCase();
    if (accounts.some((a) => a.email.toLowerCase() === email)) {
      return { ok: false, error: 'Alamat email ini sudah terdaftar. Silakan masuk menggunakan akun tersebut.' };
    }

    const created: LocalAccountRecord = {
      id: `usr-cus-${Date.now()}`,
      email,
      password: input.password,
      name: input.fullName.trim(),
      role: 'customer',
      phone: input.phone.trim(),
      address: input.address?.trim() ?? '',
      accountStatus: 'active',
      emailVerified: true,
      notificationPrefs: { booking: true, promo: true, security: true },
      customerId: `cus-${Date.now()}`,
      mfaRequired: false,
      createdAt: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
    setAccounts((prev) => [...prev, created]);
    return { ok: true };
  };

  const registerStaff = async (input: StaffRegisterInput) => {
    const check = validatePasswordStrength(input.password);
    if (!check.valid) return { ok: false, error: check.hint };

    try {
      const res = await fetch('/api/v1/auth/register/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (res.status !== 404 && res.status !== 502 && res.status !== 503) {
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data.message ?? 'Pendaftaran staf gagal.' };
      }
    } catch {
      // Standalone mode
    }

    const email = input.email.trim().toLowerCase();
    if (accounts.some((a) => a.email.toLowerCase() === email)) {
      return { ok: false, error: 'Alamat email ini sudah terdaftar.' };
    }

    const isDirectAdminCreate = user?.role === 'admin' || user?.role === 'owner';
    const created: LocalAccountRecord = {
      id: `usr-stf-${Date.now()}`,
      email,
      password: input.password,
      name: input.fullName.trim(),
      role: 'staff',
      phone: input.phone.trim(),
      accountStatus: isDirectAdminCreate ? 'active' : 'pending_approval',
      emailVerified: isDirectAdminCreate,
      notificationPrefs: { booking: true, promo: false, security: true },
      staffId: `stf-${Date.now()}`,
      staffPosition: input.position.trim(),
      staffSpecialties: input.specialties,
      staffAvailability: 'available',
      staffPublishableExp: input.experienceNote?.trim() ?? '',
      mfaRequired: false,
      createdAt: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
    setAccounts((prev) => [...prev, created]);
    return {
      ok: true,
      message: isDirectAdminCreate
        ? 'Akun staf berhasil dibuat dan langsung aktif.'
        : 'Pendaftaran staf berhasil dikirim. Akun akan aktif setelah diverifikasi dan disetujui oleh Admin atau Owner.',
    };
  };

  const createAdminByOwner = async (input: AdminCreateInput) => {
    if (user?.isDemo) {
      return { ok: false, error: 'Mode Demo dibatasi: pembuatan akun Admin produksi tidak diizinkan dalam sesi demo.' };
    }
    if (user?.role !== 'owner') {
      return { ok: false, error: 'Akses ditolak: Hanya Owner yang dapat membuat akun Admin.' };
    }
    const check = validatePasswordStrength(input.password);
    if (!check.valid) return { ok: false, error: check.hint };

    try {
      const res = await fetch('/api/v1/owner/users/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(input),
      });
      if (res.status !== 404 && res.status !== 502 && res.status !== 503) {
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data.message ?? 'Pembuatan akun Admin gagal.' };
      }
    } catch {
      // Standalone mode
    }

    const email = input.email.trim().toLowerCase();
    if (accounts.some((a) => a.email.toLowerCase() === email)) {
      return { ok: false, error: 'Email Admin sudah terdaftar.' };
    }

    const created: LocalAccountRecord = {
      id: `usr-adm-${Date.now()}`,
      email,
      password: input.password,
      name: input.fullName.trim(),
      role: 'admin',
      phone: input.phone.trim(),
      accountStatus: 'active',
      emailVerified: true,
      notificationPrefs: { booking: true, promo: false, security: true },
      mfaRequired: true,
      createdAt: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
    };
    setAccounts((prev) => [...prev, created]);
    return { ok: true };
  };

  const updateManagedUserStatus = async (userId: string, status: AccountStatus) => {
    if (user?.isDemo) {
      return { ok: false, error: 'Mode Demo dibatasi: perubahan status akun operasional tidak diizinkan.' };
    }
    if (user?.role !== 'owner' && user?.role !== 'admin') {
      return { ok: false, error: 'Akses ditolak.' };
    }
    const target = accounts.find((a) => a.id === userId);
    if (!target) return { ok: false, error: 'Akun tidak ditemukan.' };
    if (target.role === 'owner' || (target.role === 'admin' && user.role !== 'owner')) {
      return { ok: false, error: 'Anda tidak berwenang mengubah status akun ini.' };
    }

    try {
      await fetch(`/api/v1/management/users/${userId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
    } catch {
      // Standalone fallback
    }

    setAccounts((prev) =>
      prev.map((a) =>
        a.id === userId ? { ...a, accountStatus: status, emailVerified: status === 'active' ? true : a.emailVerified } : a
      )
    );
    return { ok: true };
  };

  const updateProfile = async (patch: ProfilePatchInput) => {
    if (!user) return { ok: false, error: 'Anda belum login.' };
    try {
      await fetch('/api/v1/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(patch),
      });
    } catch {
      // Standalone fallback
    }

    let updatedUser: AuthUser | null = null;
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.id !== user.id) return a;
        const next: LocalAccountRecord = {
          ...a,
          name: patch.name?.trim() || a.name,
          phone: patch.phone?.trim() || a.phone,
          address: patch.address !== undefined ? patch.address.trim() : a.address,
          avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : a.avatarUrl,
          notificationPrefs: patch.notificationPrefs ? { ...patch.notificationPrefs } : a.notificationPrefs,
          staffPosition: a.role === 'staff' && patch.staffPosition ? patch.staffPosition.trim() : a.staffPosition,
          staffSpecialties: a.role === 'staff' && patch.staffSpecialties ? patch.staffSpecialties : a.staffSpecialties,
          staffAvailability: a.role === 'staff' && patch.staffAvailability ? patch.staffAvailability : a.staffAvailability,
          staffPublishableExp:
            a.role === 'staff' && patch.staffPublishableExp !== undefined
              ? patch.staffPublishableExp.trim()
              : a.staffPublishableExp,
        };
        updatedUser = toAuthUser(next);
        return next;
      })
    );

    if (updatedUser) {
      setUser(updatedUser);
      const remembered = Boolean(localStorage.getItem(SESSION_KEY));
      persistSession(updatedUser, remembered);
    }
    return { ok: true };
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!user) return { ok: false, error: 'Anda belum login.' };
    if (user.isDemo) {
      return { ok: false, error: 'Mode Demo dibatasi: kata sandi akun demo tidak dapat diubah.' };
    }
    const check = validatePasswordStrength(newPassword);
    if (!check.valid) return { ok: false, error: check.hint };

    const account = accounts.find((a) => a.id === user.id);
    if (!account || account.password !== currentPassword) {
      return { ok: false, error: 'Kata sandi lama tidak sesuai.' };
    }

    try {
      await fetch('/api/v1/profile/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
    } catch {
      // Standalone fallback
    }

    setAccounts((prev) => prev.map((a) => (a.id === user.id ? { ...a, password: newPassword } : a)));
    return { ok: true };
  };

  const requestPasswordReset = async (email: string) => {
    const normalized = email.trim().toLowerCase();
    try {
      await fetch('/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized }),
      });
    } catch {
      // Standalone mode
    }
    const exists = accounts.some((a) => a.email.toLowerCase() === normalized);
    let preview: string | undefined;
    if (exists) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      setResetCodes((prev) => ({ ...prev, [normalized]: { code, expiresAt: Date.now() + 15 * 60_000 } }));
      preview = code;
    }
    return {
      ok: true,
      resetCodePreview: preview,
      message: 'Jika alamat email terdaftar, kode pemulihan 6 digit telah diterbitkan (berlaku 15 menit).',
    };
  };

  const completePasswordReset = async (email: string, resetCode: string, newPassword: string) => {
    const check = validatePasswordStrength(newPassword);
    if (!check.valid) return { ok: false, error: check.hint };

    const normalized = email.trim().toLowerCase();
    const record = resetCodes[normalized];
    if (!record || record.code !== resetCode.trim() || Date.now() > record.expiresAt) {
      return { ok: false, error: 'Kode pemulihan salah atau telah kedaluwarsa.' };
    }

    try {
      await fetch('/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized, resetCode, newPassword }),
      });
    } catch {
      // Standalone mode
    }

    setAccounts((prev) =>
      prev.map((a) => (a.email.toLowerCase() === normalized ? { ...a, password: newPassword } : a))
    );
    setResetCodes((prev) => {
      const copy = { ...prev };
      delete copy[normalized];
      return copy;
    });
    return { ok: true };
  };

  const logoutOtherDevices = async () => {
    try {
      await fetch('/api/v1/auth/logout-others', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore
    }
    const others = activeSessions.filter((s) => !s.isCurrent).length;
    setActiveSessions((prev) => prev.filter((s) => s.isCurrent));
    return others;
  };

  const logout = async () => {
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore
    }
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  };

  const logoutAllDevices = async () => {
    try {
      await fetch('/api/v1/auth/logout-all', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore
    }
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    setActiveSessions([]);
    setUser(null);
  };

  const managedUsers: ManagedUserSummary[] = useMemo(
    () =>
      accounts.map((a) => ({
        id: a.id,
        name: a.name,
        email: a.email,
        phone: a.phone,
        role: a.role,
        accountStatus: a.accountStatus,
        staffPosition: a.staffPosition,
        staffSpecialties: a.staffSpecialties,
        createdAt: a.createdAt,
      })),
    [accounts]
  );

  const value = useMemo(
    () => ({
      user,
      isLoading,
      managedUsers,
      activeSessions,
      loginHistory,
      login,
      demoLogin,
      registerCustomer,
      registerStaff,
      createAdminByOwner,
      updateManagedUserStatus,
      updateProfile,
      changePassword,
      requestPasswordReset,
      completePasswordReset,
      logoutOtherDevices,
      logout,
      logoutAllDevices,
    }),
    [user, isLoading, managedUsers, activeSessions, loginHistory]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
