import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { ToastItem } from '../types/cadence';

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TONE_STYLES: Record<ToastItem['tone'], string> = {
  indigo: 'border-indigo-500/35 bg-white dark:bg-[#16191E] text-indigo-500',
  amber: 'border-amber-500/35 bg-white dark:bg-[#16191E] text-amber-500',
  emerald: 'border-emerald-500/40 bg-white dark:bg-[#16191E] text-emerald-500',
  slate: 'border-slate-300 dark:border-white/10 bg-white dark:bg-[#16191E] text-slate-400',
};

export const ToastStack: React.FC<ToastStackProps> = ({ toasts, onDismiss }) => {
  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full px-4 sm:px-0"
      aria-live="polite"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-xl ${TONE_STYLES[toast.tone]}`}
          >
            {toast.tone === 'emerald' ? (
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                {toast.message}
              </p>
              {toast.subtext && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {toast.subtext}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
