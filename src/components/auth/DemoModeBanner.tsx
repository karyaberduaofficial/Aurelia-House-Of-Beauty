import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, ShieldAlert, Sparkles } from 'lucide-react';
import { useAuth } from '../../store/AuthContext';

export function DemoModeBanner() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [minutesLeft, setMinutesLeft] = useState<number>(60);

  useEffect(() => {
    if (!user?.isDemo || !user.demoExpiresAt) return;
    const calc = () => {
      const diff = new Date(user.demoExpiresAt!).getTime() - Date.now();
      setMinutesLeft(Math.max(1, Math.ceil(diff / 60_000)));
    };
    calc();
    const timer = window.setInterval(calc, 30_000);
    return () => window.clearInterval(timer);
  }, [user?.isDemo, user?.demoExpiresAt]);

  if (!user?.isDemo) return null;

  const roleLabel =
    user.role === 'owner'
      ? 'Demo Owner'
      : user.role === 'admin'
        ? 'Demo Admin'
        : user.role === 'staff'
          ? 'Demo Staf'
          : 'Demo Customer';

  const handleExitDemo = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-[#E8C9CE] bg-gradient-to-r from-[#463735] via-[#5A4244] to-[#463735] px-4 py-2 text-xs text-[#F8F4EF]"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#C9AE83] px-2.5 py-0.5 text-[10.5px] font-bold tracking-wider text-[#2A1F1E] uppercase">
            <Sparkles className="h-3 w-3" /> Mode Demo · {roleLabel}
          </span>
          <span className="flex items-center gap-1.5 text-[11.5px] text-[#EFE6DC]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#E6CFA8]" />
            Lingkungan demo terisolasi dari data produksi · Perubahan konfigurasi sensitif dibatasi · Sisa sesi ~{minutesLeft} mnt
          </span>
        </div>
        <button
          type="button"
          onClick={handleExitDemo}
          className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-[#E6CFA8]/45 bg-white/10 px-3 text-[11px] font-semibold text-white transition-colors hover:bg-white/20"
        >
          <LogOut className="h-3 w-3" />
          Keluar Mode Demo
        </button>
      </div>
    </div>
  );
}
