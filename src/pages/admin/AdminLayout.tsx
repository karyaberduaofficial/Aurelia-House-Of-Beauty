import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CreditCard,
  Flower2,
  LogOut,
  MessageSquare,
  Package,
  UserCog,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import { DemoModeBanner } from '../../components/auth/DemoModeBanner';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { settings, qaList, inventory } = useBeautyFlow();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const unreadQa = qaList.filter((q) => ['New', 'Assigned', 'Waiting for Staff'].includes(q.status)).length;
  const lowStockCount = inventory.filter((p) => p.stock <= p.minStock).length;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium transition-colors ${
      isActive ? 'bg-[#B97883] font-semibold text-white' : 'text-[#6B5A57] hover:bg-[#EFE6DC]/70 hover:text-[#463735]'
    }`;

  const handleLogout = async () => {
    await logout();
    navigate('/login/admin', { replace: true });
  };

  return (
    <div className="font-operational flex min-h-dvh flex-col bg-[#FAF7F4] text-[#463735]">
      <DemoModeBanner />
      <div className="flex flex-1 flex-col lg:flex-row">
      {/* Mode A Warm Ivory Sidebar */}
      <aside className="flex w-full flex-col border-b border-[#E8DFD7] bg-[#F5EFE9] px-3.5 py-4 lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between border-b border-[#E8DFD7] px-2 pb-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E8C9CE] bg-[#F7ECEE] text-[#B97883]">
              <Flower2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-editorial truncate text-base font-bold text-[#463735]">{settings.brandName}</p>
              <p className="text-[10.5px] text-[#7C6B68]">Admin Operasional</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar dari akun Admin"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8DFD7] bg-white text-[#7C6B68] hover:text-[#A83A4A] lg:hidden"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>

        <nav aria-label="Navigasi Admin" className="mt-4 flex flex-1 flex-row gap-1 overflow-x-auto lg:flex-col">
          <NavLink to="/admin" end className={linkClass}>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <CalendarDays className="h-4 w-4" /> Dashboard &amp; Jadwal
            </span>
          </NavLink>
          <NavLink to="/admin/pos" className={linkClass}>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <CreditCard className="h-4 w-4" /> POS &amp; Treatment
            </span>
          </NavLink>
          <NavLink to="/admin/qa-staf" className={linkClass}>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <MessageSquare className="h-4 w-4" /> Q&amp;A, Staf &amp; CMS
            </span>
            {unreadQa > 0 && (
              <span className="ml-2 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-[#B97883]">
                {unreadQa}
              </span>
            )}
          </NavLink>
          <NavLink to="/admin/inventory" className={linkClass}>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <Package className="h-4 w-4" /> Inventory &amp; BOM
            </span>
            {lowStockCount > 0 && (
              <span className="ml-2 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-[#B97883]">
                {lowStockCount}
              </span>
            )}
          </NavLink>
          <NavLink to="/admin/profil" className={linkClass}>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <UserCog className="h-4 w-4" /> Profil &amp; Akun Admin
            </span>
          </NavLink>
        </nav>

        <div className="mt-4 hidden space-y-2 border-t border-[#E8DFD7] pt-3 lg:block">
          <div className="flex items-center gap-2.5 px-2 pb-1">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#B97883] text-xs font-bold text-white">
              AD
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#463735]">{user?.name ?? 'Admin Operasional'}</p>
              <p className="text-[10.5px] text-[#2F7D57]">MFA Terverifikasi · Role Admin</p>
            </div>
          </div>

          <Link
            to="/"
            className="flex w-full items-center gap-2 rounded-xl border border-[#E8DFD7] bg-white px-3 py-2 text-xs font-medium text-[#6B5A57] hover:bg-[#FAF7F4]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Lihat Website Publik
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#A83A4A] hover:bg-[#FBEFEF]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar dari Sesi Admin
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
