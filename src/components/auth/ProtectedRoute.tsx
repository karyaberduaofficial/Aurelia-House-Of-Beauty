import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowRight, LogOut } from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import type { UserRole } from '../../types/domain';
import { getHomeRouteForRole, getLoginRouteForRole } from '../../utils/security';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  primaryRole: UserRole;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Pelanggan',
  staff: 'Staf Layanan',
  admin: 'Admin Operasional',
  owner: 'Owner Eksekutif',
};

export function ProtectedRoute({ allowedRoles, primaryRole, children }: ProtectedRouteProps) {
  const { user, logout } = useAuth();
  const location = useLocation();

  // Unauthenticated -> redirect cleanly to the target role's dedicated login route
  if (!user) {
    const loginPath = getLoginRouteForRole(primaryRole);
    return <Navigate to={loginPath} state={{ from: location.pathname }} replace />;
  }

  // Authenticated with an unauthorized role -> explicit 403 block (never silent fallback)
  if (!allowedRoles.includes(user.role)) {
    const ownHome = getHomeRouteForRole(user.role);
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F8F4EF] px-4 py-12 text-[#463735]">
        <div className="w-full max-w-md rounded-3xl border border-[#E8DFD7] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F0CFD4] bg-[#FBEFEF] text-[#A83A4A]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <p className="mt-4 text-[11px] font-bold tracking-[0.16em] text-[#A83A4A] uppercase">
            HTTP 403 · AKSES DITOLAK
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-[#463735]">
            Area Khusus {ROLE_LABELS[primaryRole]}
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-[#6B5A57]">
            Anda saat ini masuk sebagai <strong>{user.name}</strong> ({ROLE_LABELS[user.role]}). Role ini
            tidak memiliki otorisasi untuk membuka halaman <strong>{location.pathname}</strong>.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              to={ownHome}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#B97883] px-5 text-xs font-semibold text-white hover:bg-[#A46570]"
            >
              Ke Dashboard {ROLE_LABELS[user.role]}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#E8DFD7] bg-white px-5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar &amp; Ganti Akun
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
