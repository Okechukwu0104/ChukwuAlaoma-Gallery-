import { X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const borderTone =
          toast.tone === 'error'
            ? 'border-red-400/40'
            : toast.tone === 'gold'
              ? 'border-[#CFA65B]/45'
              : 'border-[#312A24]';
        const titleTone =
          toast.tone === 'error'
            ? 'text-red-300'
            : toast.tone === 'gold'
              ? 'text-[#DFBA74]'
              : 'text-[#F5EFE4]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-gallery-fade bg-[#1B1714]/95 backdrop-blur border ${borderTone} rounded-xl px-4 py-3.5 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.8)] flex items-start justify-between gap-3`}
          >
            <div className="space-y-0.5 min-w-0">
              <p className={`text-sm font-medium leading-snug ${titleTone}`}>{toast.title}</p>
              {toast.description ? (
                <p className="text-xs text-[#B5AA9B] leading-relaxed">{toast.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors p-0.5 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
