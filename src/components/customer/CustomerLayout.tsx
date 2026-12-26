import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  Home,
  MessageCircle,
  Sparkles,
  User,
  Phone,
  ShieldCheck,
  Flower2,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { buildWhatsAppUrl } from '../../utils/format';
import { PwaStatusBanners } from '../pwa/PwaBanners';
import { LiveQaWidget } from './LiveQaWidget';

export function CustomerLayout({ children }: { children: React.ReactNode }) {
  const { settings, role, setRole } = useBeautyFlow();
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

  const switchPortal = (target: 'customer' | 'admin' | 'owner') => {
    setRole(target);
    if (target === 'admin') navigate('/admin');
    else if (target === 'owner') navigate('/owner');
    else navigate('/');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#F8F4EF] pb-16 text-[#463735] md:pb-0">
      <PwaStatusBanners />

      {/* Top Editorial Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#EFE6DC] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8C9CE] bg-[#F7ECEE] text-[#B97883]">
              <Flower2 className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-editorial text-xl font-semibold tracking-tight text-[#463735]">
                  {settings.brandName}
                </span>
                {settings.isSimulation && (
                  <span className="rounded-full border border-[#E8C9CE] bg-[#F7ECEE] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#9A5562]">
                    SIMULASI
                  </span>
                )}
              </div>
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

          <div className="flex items-center gap-2">
            {/* Role preview switcher for evaluating Customer / Admin / Owner portals */}
            <div
              role="group"
              aria-label="Pilih Peran Pratinjau"
              className="hidden items-center rounded-xl border border-[#E8DFD7] bg-[#F8F4EF] p-0.5 text-[11px] sm:inline-flex"
            >
              {(['customer', 'admin', 'owner'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => switchPortal(r)}
                  className={`rounded-lg px-2.5 py-1 font-semibold capitalize transition-colors ${
                    role === r ? 'bg-white text-[#463735] shadow-2xs' : 'text-[#7C6B68] hover:text-[#463735]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <Link
              to="/booking"
              className="inline-flex min-h-[40px] items-center rounded-xl bg-[#B97883] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A46570] sm:text-sm"
            >
              Booking Sekarang
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="mt-16 border-t border-[#E8DFD7] bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <span className="font-editorial text-2xl font-semibold text-[#463735]">
                {settings.brandName}
              </span>
              <span className="rounded-full bg-[#F7ECEE] px-2 py-0.5 text-[10px] font-semibold text-[#9A5562]">
                SIMULASI
              </span>
            </div>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[#7C6B68]">
              {settings.tagline} — Salon kecantikan &amp; relaksasi wellness non-medis pada satu lokasi di{' '}
              {settings.locationArea}.
            </p>
            <p className="mt-3 text-xs text-[#7C6B68]">{settings.addressExample}</p>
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
            <h2 className="text-xs font-semibold tracking-wider text-[#463735] uppercase">Akses Portal</h2>
            <div className="mt-3 flex flex-col items-start gap-2 text-xs">
              <Link to="/portal" className="text-[#6B5A57] hover:text-[#B97883]">
                Portal Pelanggan &amp; QR Check-in
              </Link>
              <button
                type="button"
                onClick={() => switchPortal('admin')}
                className="flex items-center gap-1.5 text-[#6B5A57] hover:text-[#B97883]"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Dashboard Admin Operasional
              </button>
              <button
                type="button"
                onClick={() => switchPortal('owner')}
                className="flex items-center gap-1.5 text-[#6B5A57] hover:text-[#B97883]"
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Dashboard Owner Executive BI
              </button>
            </div>
          </div>
        </div>
        <div className="border-t border-[#EFE6DC] bg-[#F8F4EF] px-4 py-4 text-center text-[11px] text-[#7C6B68]">
          © 2026 {settings.brandName} · BeautyFlow PWA · Data operasional, harga, foto &amp; lokasi bersifat simulasi sebelum verifikasi Owner.
        </div>
      </footer>

      {/* Floating WhatsApp Admin & Live Q&A pills (Matches Screen 01) */}
      <div className="fixed right-4 bottom-20 z-30 flex flex-col items-end gap-2 sm:right-6 md:bottom-6">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Membuka percakapan WhatsApp eksternal ke nomor Admin"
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
          Tanya Staf (Q&amp;A)
        </button>
      </div>

      <LiveQaWidget open={qaOpen} onClose={() => setQaOpen(false)} />

      {/* Mobile PWA Bottom Thumb Navigation (Matches Screen 01 & 06) */}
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
