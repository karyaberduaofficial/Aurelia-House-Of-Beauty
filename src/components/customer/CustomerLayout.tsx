import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  Flower2,
  Home,
  LogIn,
  LogOut,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import { buildWhatsAppUrl } from '../../utils/format';
import { getHomeRouteForRole } from '../../utils/security';
import { PwaStatusBanners } from '../pwa/PwaBanners';
import { LiveQaWidget } from './LiveQaWidget';

export function CustomerLayout({ children }: { children: React.ReactNode }) {
  const { settings } = useBeautyFlow();
  const { user, logout } = useAuth();
  const [qaOpen, setQaOpen] = useState(false);
  const navigate = useNavigate();

  const waUrl = buildWhatsAppUrl(
    settings.whatsappAdminNumber,
    `Halo Admin ${settings.brandName}, saya ingin bertanya mengenai layanan salon & wellness.`
  );

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm transition-colors ${
      isActive ? 'font-semibold text-[#B97883]' : 'text-[#6B5A57] hover:text-[#463735]'
    }`;

  return (
    <div className="flex min-h-dvh w-full max-w-full flex-col overflow-x-clip bg-[#F8F4EF] pb-16 text-[#463735] md:pb-0">
      <PwaStatusBanners />

      {/* Clean Editorial Navbar — Zero Simulation Badges, Real Role-Based Auth */}
      <header className="sticky top-0 z-30 border-b border-[#EFE6DC] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
          <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E8C9CE] bg-[#F7ECEE] text-[#B97883] sm:h-9 sm:w-9">
              <Flower2 className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <span className="font-editorial block truncate text-base leading-tight font-semibold tracking-tight text-[#463735] sm:text-xl">
                {settings.brandName}
              </span>
              <p className="hidden text-[11px] text-[#7C6B68] sm:block">{settings.locationArea}</p>
            </div>
          </Link>

          <nav aria-label="Navigasi Utama" className="hidden items-center gap-6 lg:flex">
            <NavLink to="/" end className={navLinkClass}>
              Beranda
            </NavLink>
            <NavLink to="/layanan" className={navLinkClass}>
              Layanan
            </NavLink>
            <NavLink to="/tim" className={navLinkClass}>
              Tim Kami
            </NavLink>
            <NavLink to="/ruangan" className={navLinkClass}>
              Ruangan &amp; Lokasi
            </NavLink>
            <NavLink to="/portal" className={navLinkClass}>
              Portal Saya
            </NavLink>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  to={getHomeRouteForRole(user.role)}
                  className="hidden min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-[#FAF7F4] px-3 text-xs font-semibold text-[#463735] hover:bg-[#EFE6DC] sm:inline-flex"
                >
                  <User className="h-3.5 w-3.5 text-[#B97883]" />
                  {user.name.split(' ')[0]}
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                  aria-label="Keluar dari akun"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8DFD7] bg-white text-[#7C6B68] hover:bg-[#FAF7F4] hover:text-[#463735] sm:h-10 sm:w-10"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#D8CAC0] bg-white px-2.5 text-xs font-semibold text-[#463735] transition-colors hover:bg-[#FAF7F4] sm:min-h-[40px] sm:gap-1.5 sm:px-3.5"
              >
                <LogIn className="h-3.5 w-3.5" />
                Masuk
              </Link>
            )}

            <Link
              to="/booking"
              className="inline-flex min-h-[38px] items-center rounded-xl bg-[#B97883] px-3 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#A46570] sm:min-h-[40px] sm:px-4 sm:text-sm"
            >
              <span className="sm:hidden">Booking</span>
              <span className="hidden sm:inline">Booking Sekarang</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Clean Production Footer with Separated Role Login Paths */}
      <footer className="mt-16 border-t border-[#E8DFD7] bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <span className="font-editorial text-2xl font-semibold text-[#463735]">
              {settings.brandName}
            </span>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[#7C6B68]">
              {settings.tagline} — Salon kecantikan &amp; relaksasi wellness non-medis di{' '}
              {settings.locationArea}.
            </p>
            <p className="mt-3 text-xs text-[#7C6B68]">{settings.address}</p>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-[#463735] uppercase">Jam Operasional</h2>
            <ul className="mt-3 space-y-1.5 text-xs text-[#7C6B68]">
              <li>{settings.operatingHoursWeekday}</li>
              <li>{settings.operatingHoursSunday}</li>
              <li>{settings.holidayNote}</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-wider text-[#463735] uppercase">
              Akses Portal (Per Role)
            </h2>
            <div className="mt-3 flex flex-col items-start gap-2 text-xs">
              <Link to="/login" className="text-[#6B5A57] hover:text-[#B97883]">
                Masuk Pelanggan &amp; QR Check-in
              </Link>
              <Link to="/login/staf" className="flex items-center gap-1.5 text-[#6B5A57] hover:text-[#B97883]">
                <ShieldCheck className="h-3.5 w-3.5" /> Portal Staf Layanan
              </Link>
              <Link to="/login/admin" className="flex items-center gap-1.5 text-[#6B5A57] hover:text-[#B97883]">
                <ShieldCheck className="h-3.5 w-3.5" /> Panel Admin Operasional
              </Link>
              <Link to="/login/owner" className="flex items-center gap-1.5 text-[#6B5A57] hover:text-[#B97883]">
                <ShieldCheck className="h-3.5 w-3.5" /> Konsol Eksekutif Owner
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-[#EFE6DC] bg-[#F8F4EF] px-4 py-4 text-center text-[11px] text-[#7C6B68]">
          © 2026 {settings.brandName} · Bukit Cimanggu, Kota Bogor · Beauty, Balance, and Confidence.
        </div>
      </footer>

      {/* Floating WhatsApp Admin & Live Q&A Buttons */}
      <div className="fixed right-4 bottom-20 z-30 flex flex-col items-end gap-2 sm:right-6 md:bottom-6">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Membuka percakapan WhatsApp Admin"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#C9E6D6] bg-[#2F7D57] px-4 py-2 text-xs font-semibold text-white shadow-md transition-transform hover:-translate-y-0.5"
        >
          <Phone className="h-3.5 w-3.5" />
          WhatsApp Admin
        </a>
        <button
          type="button"
          onClick={() => setQaOpen((v) => !v)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#B97883] px-4 py-2 text-xs font-semibold text-white shadow-md transition-transform hover:-translate-y-0.5 hover:bg-[#A46570]"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Tanya Staf Aurelia
        </button>
      </div>

      <LiveQaWidget open={qaOpen} onClose={() => setQaOpen(false)} />

      {/* Mobile PWA Bottom Navigation */}
      <nav
        aria-label="Navigasi Mobile"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#E8DFD7] bg-white/98 py-1.5 md:hidden"
      >
        {[
          { to: '/', label: 'Beranda', icon: Home },
          { to: '/layanan', label: 'Layanan', icon: Sparkles },
          { to: '/booking', label: 'Booking', icon: CalendarCheck2 },
          { to: '/portal', label: 'Profil', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium ${
                  isActive ? 'text-[#B97883]' : 'text-[#7C6B68]'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
