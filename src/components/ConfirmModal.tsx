import { AlertTriangle, X } from 'lucide-react';
import { ConfirmDialogState } from '../types/analytics';

interface ConfirmModalProps {
  dialog: ConfirmDialogState;
  onCancel: () => void;
}

export function ConfirmModal({ dialog, onCancel }: ConfirmModalProps) {
  if (!dialog.isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#0D1A14] border border-[#E2E8F0] dark:border-emerald-950/80 shadow-xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 p-6 pb-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-lg shrink-0 flex items-center justify-center ${
                dialog.variant === 'danger'
                  ? 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                  : 'bg-[#D1FAE5] text-[#064E3B] dark:bg-emerald-950/60 dark:text-[#10B981]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="confirm-modal-title"
                className="text-base font-semibold text-[#0F172A] dark:text-white"
              >
                {dialog.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
                {dialog.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 dark:hover:bg-emerald-950/60 dark:hover:text-white transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-[#F8FAFC] dark:bg-[#09140F] border-t border-[#E2E8F0] dark:border-emerald-950/70">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-[#E2E8F0] dark:border-emerald-900/70 text-[#0F172A] dark:text-slate-200 bg-white dark:bg-[#0D1A14] hover:bg-slate-50 dark:hover:bg-emerald-950/40 transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              dialog.onConfirm();
              onCancel();
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg text-white transition-colors whitespace-nowrap ${
              dialog.variant === 'danger'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#059669] hover:bg-[#047857]'
            }`}
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
