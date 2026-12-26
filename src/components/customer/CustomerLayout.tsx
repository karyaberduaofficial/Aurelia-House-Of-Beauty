import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  Clock,
  Flower2,
  Home,
  Instagram,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import { buildWhatsAppUrl } from '../../utils/format';
import { getHomeRouteForRole } from '../../utils/security';
import { DemoModeBanner } from '../auth/DemoModeBanner';
import { CurvedDivider } from '../motion/BeautyMotion';
import { PwaStatusBanners } from '../pwa/PwaBanners';
import { LiveQaWidget } from './LiveQaWidget';

export function CustomerLayout({ children }: { children: React.ReactNode }) {
  const { settings } = useBeautyFlow();
  const { user, logout } = useAuth();
  const [qaOpen, setQaOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const waUrl = buildWhatsAppUrl(
    settings.whatsappAdminNumber,
    `Halo Admin ${settings.brandName}, saya ingin bertanya mengenai layanan salon & wellness.`
  );

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-sm transition-colors after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-full after:origin-left after:bg-[#B97883] after:transition-transform after:duration-300 ${
      isActive
        ? 'font-semibold text-[#B97883] after:scale-x-100'
        : 'text-[#6B5A57] after:scale-x-0 hover:text-[#463735] hover:after:scale-x-100'
    }`;

  return (
    <div className="flex min-h-dvh w-full max-w-full flex-col overflow-x-clip bg-[#F8F4EF] pb-16 text-[#463735] md:pb-0">
      <DemoModeBanner />
      <PwaStatusBanners />

      {/* Editorial Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#EFE6DC]/90 bg-white/92 backdrop-blur-md transition-shadow">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
          <Link to="/" className="group flex min-w-0 items-center gap-2 sm:gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E8C9CE] bg-[#F7ECEE] text-[#B97883] transition-transform duration-300 group-hover:rotate-6 sm:h-9 sm:w-9">
              <Flower2 className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <div className="min-w-0">
              <span className="font-editorial block truncate text-base leading-tight font-semibold tracking-tight text-[#463735] sm:text-xl">
                {settings.brandName}
              </span>
              <p className="hidden text-[11px] text-[#7C6B68] sm:block">{settings.locationArea}</p>
            </div>
          </Link>

          <nav aria-label="Navigasi Utama" className="hidden items-center gap-7 lg:flex">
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
                  className="hidden min-h-[38px] items-center gap-1.5 rounded-full border border-[#E8DFD7] bg-[#FAF7F4] px-3.5 text-xs font-semibold text-[#463735] transition-colors hover:bg-[#EFE6DC] sm:inline-flex"
                >
                  <User className="h-3.5 w-3.5 text-[#B97883]" />
                  {user.name.split(' ')[0]}
                  {user.isDemo && (
                    <span className="rounded-full bg-[#C9AE83]/30 px-1.5 py-0.5 text-[9.5px] font-bold text-[#7A5422]">
                      DEMO
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                  aria-label="Keluar dari akun"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8DFD7] bg-white text-[#7C6B68] transition-colors hover:bg-[#FAF7F4] hover:text-[#463735] sm:h-10 sm:w-10"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#D8CAC0] bg-white px-3 text-xs font-semibold text-[#463735] transition-all hover:border-[#B97883] hover:bg-[#FAF7F4] sm:min-h-[40px] sm:gap-1.5 sm:px-4"
              >
                <LogIn className="h-3.5 w-3.5" />
                Masuk
              </Link>
            )}

            <Link
              to="/booking"
              className="inline-flex min-h-[38px] items-center rounded-full bg-[#B97883] px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#A46570] sm:min-h-[40px] sm:px-5 sm:text-sm"
            >
              <span className="sm:hidden">Booking</span>
              <span className="hidden sm:inline">Booking Sekarang</span>
            </Link>
          </div>
        </div>
      </header>

      <main key={location.pathname} className="animate-page-enter flex-1">
        {children}
      </main>

      {/* Editorial Salon Footer (Zero Role Portal Links — Pure Beauty Brand & Customer Information) */}
      <div className="mt-16">
        <CurvedDivider fill="#FFFFFF" />
        <footer className="bg-white text-[#463735]">
          <div className="mx-auto max-w-7xl px-4 pt-6 pb-12 sm:px-6">
            {/* Editorial Brand Intro Strip */}
            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#EFE6DC] pb-8">
              <div className="max-w-lg">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8C9CE] bg-[#F7ECEE] text-[#B97883]">
                    <Flower2 className="h-4 w-4" />
                  </span>
                  <span className="font-editorial text-3xl font-semibold tracking-tight text-[#463735]">
                    {settings.brandName}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#6B5A57]">
                  {settings.tagline} — Destinasi perawatan rambut, kuku, wajah, dan relaksasi wellness non-medis
                  bernuansa hangat, higienis, dan transparan di {settings.locationArea}.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to="/booking"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#B97883] px-5 text-xs font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#A46570]"
                >
                  Reservasi Jadwal
                </Link>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#E8DFD7] bg-[#FAF7F4] px-5 text-xs font-semibold text-[#463735] transition-colors hover:border-[#B97883] hover:bg-[#F7ECEE]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#2F7D57]" />
                  Konsultasi WhatsApp
                </a>
              </div>
            </div>

            {/* 4 Relevant Salon Columns */}
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {/* 1. Tentang Aurelia */}
              <div>
                <h2 className="text-[11px] font-bold tracking-[0.16em] text-[#B97883] uppercase">
                  Tentang Aurelia
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-[#6B5A57]">
                  <li>
                    <Link to="/" className="transition-colors hover:text-[#B97883]">
                      Profil Salon
                    </Link>
                  </li>
                  <li>
                    <Link to="/#filosofi" className="transition-colors hover:text-[#B97883]">
                      Filosofi Pelayanan Non-Medis
                    </Link>
                  </li>
                  <li>
                    <Link to="/ruangan" className="transition-colors hover:text-[#B97883]">
                      Keunggulan &amp; Virtual Tour 360°
                    </Link>
                  </li>
                  <li>
                    <Link to="/tim" className="transition-colors hover:text-[#B97883]">
                      Tim Profesional Kami
                    </Link>
                  </li>
                </ul>
              </div>

              {/* 2. Layanan */}
              <div>
                <h2 className="text-[11px] font-bold tracking-[0.16em] text-[#B97883] uppercase">
                  Layanan
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-[#6B5A57]">
                  {[
                    { label: 'Hair Treatment', cat: 'Hair' },
                    { label: 'Hair Coloring', cat: 'Hair Coloring' },
                    { label: 'Nail Treatment', cat: 'Nail' },
                    { label: 'Facial Treatment', cat: 'Facial' },
                    { label: 'Brow & Lash', cat: 'Brow & Lash' },
                    { label: 'Body & Wellness', cat: 'Body & Wellness' },
                  ].map((item) => (
                    <li key={item.cat}>
                      <Link
                        to={`/layanan?kategori=${encodeURIComponent(item.cat)}`}
                        className="transition-colors hover:text-[#B97883]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 3. Informasi Pelanggan */}
              <div>
                <h2 className="text-[11px] font-bold tracking-[0.16em] text-[#B97883] uppercase">
                  Informasi Pelanggan
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs text-[#6B5A57]">
                  <li>
                    <Link to="/booking" className="transition-colors hover:text-[#B97883]">
                      Cara Booking Online
                    </Link>
                  </li>
                  <li>
                    <Link to="/#faq" className="transition-colors hover:text-[#B97883]">
                      Kebijakan Reservasi &amp; Deposit
                    </Link>
                  </li>
                  <li>
                    <Link to="/#faq" className="transition-colors hover:text-[#B97883]">
                      Kebijakan Pembatalan &amp; Reschedule
                    </Link>
                  </li>
                  <li>
                    <Link to="/portal" className="transition-colors hover:text-[#B97883]">
                      Membership &amp; Loyalty Point
                    </Link>
                  </li>
                  <li>
                    <Link to="/#faq" className="transition-colors hover:text-[#B97883]">
                      Pertanyaan Umum (FAQ)
                    </Link>
                  </li>
                </ul>
              </div>

              {/* 4. Hubungi Kami */}
              <div>
                <h2 className="text-[11px] font-bold tracking-[0.16em] text-[#B97883] uppercase">
                  Hubungi Kami
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#6B5A57]">
                  <li className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B97883]" />
                    <span>{settings.address}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#2F7D57]" />
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#463735] hover:text-[#B97883]"
                    >
                      WhatsApp: +{settings.whatsappAdminNumber}
                    </a>
                  </li>
                  <li className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#B97883]" />
                    <a href={`mailto:${settings.email}`} className="hover:text-[#B97883]">
                      {settings.email}
                    </a>
                  </li>
                  <li className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9AE83]" />
                    <span>
                      {settings.operatingHoursWeekday}
                      <br />
                      {settings.operatingHoursSunday}
                    </span>
                  </li>
                  <li className="flex items-center gap-3 pt-1">
                    <a
                      href="https://instagram.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F4] px-2.5 py-1 text-[11px] font-medium text-[#6B5A57] transition-colors hover:bg-[#F7ECEE] hover:text-[#B97883]"
                    >
                      <Instagram className="h-3 w-3" /> @aureliahouseofbeauty
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="border-t border-[#EFE6DC] bg-[#FAF7F4] px-4 py-4">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-[11px] text-[#7C6B68] sm:px-6">
              <span>© 2026 {settings.brandName}. Seluruh hak cipta dilindungi.</span>
              <span className="font-editorial text-xs italic text-[#9A5562]">
                Beauty, Balance, and Confidence · Bukit Cimanggu, Kota Bogor
              </span>
            </div>
          </div>
        </footer>
      </div>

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
