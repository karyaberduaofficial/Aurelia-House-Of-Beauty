import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';

export function ToastViewport() {
  const { toasts, dismissToast } = useBeautyFlow();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2 sm:bottom-6"
    >
      {toasts.map((t) => {
        const icon =
          t.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F7D57]" />
          ) : t.tone === 'warning' ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#A66B24]" />
          ) : t.tone === 'error' ? (
            <XCircle className="h-4 w-4 shrink-0 text-[#A83A4A]" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#B97883]" />
          );

        return (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-[#E8DFD7] bg-white px-4 py-3 text-xs font-medium text-[#463735] shadow-lg"
          >
            {icon}
            <p className="flex-1 leading-relaxed">{t.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Tutup notifikasi"
              className="rounded p-0.5 text-[#7C6B68] hover:bg-[#F8F4EF]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
