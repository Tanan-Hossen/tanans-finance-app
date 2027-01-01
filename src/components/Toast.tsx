import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';
import type { ToastItem } from '../types';

export function ToastHost({
  toast,
  onDismiss,
}: {
  toast: ToastItem | null;
  onDismiss: () => void;
}) {
  const icon = toast?.variant === 'success'
    ? <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
    : toast?.variant === 'warning'
      ? <AlertTriangle size={18} className="text-amber-400 shrink-0" />
      : toast?.variant === 'error'
        ? <XCircle size={18} className="text-rose-400 shrink-0" />
        : <Info size={18} className="text-sky-400 shrink-0" />;

  return (
    <div
      className="fixed left-4 right-4 z-[140] pointer-events-none flex justify-center md:left-64"
      style={{ bottom: 'calc(5.6rem + max(env(safe-area-inset-bottom, 0px), 12px))' }}
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto max-w-sm w-full bg-[#0F172A] text-white border border-white/10 rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3"
          >
            {icon}
            <span className="text-sm font-medium flex-1 leading-snug">{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  onDismiss();
                }}
                className="text-xs font-bold uppercase tracking-wide text-emerald-300 hover:text-emerald-200 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/25"
              >
                {toast.actionLabel}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
