import { useEffect, useState } from 'react';
import { Download, WifiOff, RefreshCw, X } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Clean production PWA status banners:
 * - Real network offline alert (triggered only by browser offline event, zero internal test toggles)
 * - Non-disruptive Service Worker update banner
 * - Native installable PWA banner
 */
export function PwaStatusBanners() {
  const { isOffline, notify } = useBeautyFlow();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissedInstall, setDismissedInstall] = useState(false);
  const [swUpdateAvailable, setSwUpdateAvailable] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onSwUpdate = () => setSwUpdateAvailable(true);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('beautyflow:sw-update', onSwUpdate);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('beautyflow:sw-update', onSwUpdate);
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      if (res.outcome === 'accepted') {
        notify('success', 'Aurelia House of Beauty berhasil dipasang di perangkat Anda.');
      }
      setDeferredPrompt(null);
      setDismissedInstall(true);
    } else {
      notify(
        'info',
        'Untuk memasang aplikasi: pilih menu browser "Install App" atau "Add to Home Screen".'
      );
      setDismissedInstall(true);
    }
  };

  return (
    <div className="space-y-0">
      {isOffline && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1D9B3] bg-[#FDF5E8] px-4 py-2 text-xs text-[#8D5817]"
        >
          <span className="flex items-center gap-2 font-medium">
            <WifiOff className="h-4 w-4 shrink-0" />
            Koneksi internet terputus. Informasi tersimpan tetap dapat dibaca; pemesanan dan pembayaran membutuhkan koneksi aktif.
          </span>
        </div>
      )}

      {swUpdateAvailable && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8C9CE] bg-[#F7ECEE] px-4 py-2 text-xs text-[#463735]"
        >
          <span className="flex items-center gap-2 font-medium">
            <RefreshCw className="h-3.5 w-3.5 text-[#B97883]" />
            Pembaruan aplikasi tersedia.
          </span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-[#B97883] px-3 py-1 text-[11px] font-semibold text-white"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {deferredPrompt && !dismissedInstall && (
        <div className="flex items-center justify-between gap-2 border-b border-[#EFE6DC] bg-[#F7ECEE]/80 px-3 py-2 text-xs text-[#463735] sm:gap-3 sm:px-4">
          <span className="flex min-w-0 items-center gap-2">
            <Download className="h-3.5 w-3.5 shrink-0 text-[#B97883]" />
            <span className="truncate sm:whitespace-normal">
              <strong>Pasang Aplikasi Aurelia</strong>{' '}
              <span className="hidden sm:inline">— Akses booking, katalog &amp; QR Check-in lebih cepat.</span>
            </span>
          </span>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleInstall}
              className="rounded-lg bg-[#B97883] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#A46570]"
            >
              Pasang
            </button>
            <button
              type="button"
              onClick={() => setDismissedInstall(true)}
              aria-label="Tutup banner pemasangan"
              className="rounded p-1 text-[#7C6B68] hover:bg-white/70"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
