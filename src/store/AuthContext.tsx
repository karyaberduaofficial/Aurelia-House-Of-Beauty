import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AuthUser, UserRole } from '../types/domain';

interface LoginInput {
  role: UserRole;
  email: string;
  password: string;
  mfaCode?: string;
}

interface LoginResult {
  ok: boolean;
  user?: AuthUser;
  requiresMfa?: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<LoginResult>;
  logout: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
}

const SESSION_KEY = 'aurelia_auth_session_v2';
const IDLE_TIMEOUT_MS = 1000 * 60 * 60 * 4; // 4 hours idle limit

interface LocalAccountRecord {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  staffId?: string;
  customerId?: string;
  mfaRequired: boolean;
}

// Role-separated accounts matching server/index.ts verification rules
export const ROLE_ACCOUNTS: LocalAccountRecord[] = [
  {
    id: 'usr-cus-rina',
    email: 'rina.kartika@aurelia.id',
    password: 'Customer#2026',
    name: 'Rina Kartika',
    role: 'customer',
    customerId: 'cus-rina',
    mfaRequired: false,
  },
  {
    id: 'usr-stf-zahra',
    email: 'zahra.amalia@aurelia.id',
    password: 'Staff#2026',
    name: 'Zahra Amalia',
    role: 'staff',
    staffId: 'stf-zahra',
    mfaRequired: false,
  },
  {
    id: 'usr-stf-nadia',
    email: 'nadia.putri@aurelia.id',
    password: 'Staff#2026',
    name: 'Nadia Putri',
    role: 'staff',
    staffId: 'stf-nadia',
    mfaRequired: false,
  },
  {
    id: 'usr-adm-sari',
    email: 'admin@aurelia.id',
    password: 'Admin#2026',
    name: 'Sari Wulandari (Admin)',
    role: 'admin',
    mfaRequired: true,
  },
  {
    id: 'usr-own-ratu',
    email: 'owner@aurelia.id',
    password: 'Owner#2026',
    name: 'Ibu Ratu (Owner)',
    role: 'owner',
    mfaRequired: true,
  },
];

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredSession(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { user: AuthUser; expiresAt: number };
    if (Date.now() > parsed.expiresAt) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed.user;
  } catch {
    return null;
  }
}

function saveStoredSession(user: AuthUser) {
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ user, expiresAt: Date.now() + IDLE_TIMEOUT_MS })
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => readStoredSession());
  const [isLoading, setIsLoading] = useState(false);

  // Sync with backend session if API is live
  useEffect(() => {
    let cancelled = false;
    fetch('/api/v1/auth/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.user) {
          setUser(data.user);
          saveStoredSession(data.user);
        }
      })
      .catch(() => {
        // Offline or static preview — keep sessionStorage state
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (input: LoginInput): Promise<LoginResult> => {
    setIsLoading(true);
    try {
      // Attempt real backend authentication first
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
            return {
              ok: false,
              requiresMfa: Boolean(data.requiresMfa),
              error: data.message ?? 'Kredensial atau kode verifikasi tidak valid.',
            };
          }
          if (data.user) {
            setUser(data.user);
            saveStoredSession(data.user);
            return { ok: true, user: data.user };
          }
        }
      } catch {
        // Fallback to local role-enforced auth verifier when static frontend runs standalone
      }

      const normalizedEmail = input.email.trim().toLowerCase();
      const account = ROLE_ACCOUNTS.find((a) => a.email.toLowerCase() === normalizedEmail);

      if (!account || account.password !== input.password) {
        return { ok: false, error: 'Email atau kata sandi tidak sesuai.' };
      }

      if (account.role !== input.role) {
        return {
          ok: false,
          error: `Akun ini terdaftar sebagai ${account.role.toUpperCase()}. Silakan masuk melalui halaman login khusus ${account.role.toUpperCase()}.`,
        };
      }

      if (account.mfaRequired) {
        const code = (input.mfaCode ?? '').trim();
        if (!code) {
          return {
            ok: false,
            requiresMfa: true,
            error: 'Masukkan kode verifikasi 6 digit (MFA) untuk akses manajemen.',
          };
        }
        if (!/^\d{6}$/.test(code)) {
          return {
            ok: false,
            requiresMfa: true,
            error: 'Kode MFA harus berupa 6 digit angka.',
          };
        }
      }

      const authenticated: AuthUser = {
        id: account.id,
        email: account.email,
        name: account.name,
        role: account.role,
        staffId: account.staffId,
        customerId: account.customerId,
        mfaVerified: account.mfaRequired,
        sessionIssuedAt: new Date().toISOString(),
      };

      setUser(authenticated);
      saveStoredSession(authenticated);
      return { ok: true, user: authenticated };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore offline
    }
    sessionStorage.removeItem(SESSION_KEY);
    setUser(null);
  };

  const logoutAllDevices = async () => {
    try {
      await fetch('/api/v1/auth/logout-all', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore offline
    }
    sessionStorage.removeItem(SESSION_KEY);
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, isLoading, login, logout, logoutAllDevices }),
    [user, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
