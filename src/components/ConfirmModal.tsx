import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  destructive = true,
  onClose,
  onConfirm,
}: ConfirmModalProps) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#0B0907]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => !busy && onClose()}
    >
      <div
        className="w-full max-w-md studio-card rounded-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#312A24] flex items-center justify-between gap-4">
          <h2 id="confirm-modal-title" className="font-serif text-xl font-medium text-[#F5EFE4]">
            {title}
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Cancel"
            className="p-1.5 rounded-lg text-[#B5AA9B] hover:text-[#F5EFE4] transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <p className="text-sm text-[#B5AA9B] leading-relaxed">{description}</p>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-sm text-[#B5AA9B] hover:text-[#F5EFE4] border border-[#312A24] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirm}
              className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-colors inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap ${
                destructive
                  ? 'bg-red-700/90 hover:bg-red-600 text-[#F5EFE4]'
                  : 'bg-[#CFA65B] hover:bg-[#DFBA74] text-[#13100E]'
              }`}
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
