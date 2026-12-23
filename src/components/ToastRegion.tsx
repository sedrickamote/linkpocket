import { AnimatePresence, motion } from 'framer-motion';
import { Check, Trash2, X } from 'lucide-react';
import type { ToastItem } from '../types/link';
import { AMBATUBAZZ_EASE } from './motion/Stagger';

interface ToastRegionProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastRegion({ toasts, onDismiss }: ToastRegionProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed top-[66px] right-3 z-[90] grid w-[min(360px,calc(100vw-1.5rem))] gap-2.5 sm:top-[76px] sm:right-5 sm:w-[min(360px,calc(100vw-2rem))]"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isDanger = toast.variant === 'danger';
          return (
            <motion.div
              key={toast.id}
              role="status"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.28, ease: AMBATUBAZZ_EASE }}
              style={{
                boxShadow: 'var(--shadow-modal)',
                background: isDanger
                  ? 'color-mix(in srgb, var(--bg-surface) 94%, #ef4444 6%)'
                  : 'color-mix(in srgb, var(--bg-surface) 94%, #22c55e 6%)',
              }}
              className={`pointer-events-auto flex items-start gap-3 rounded-[14px] border p-3.5 text-primary backdrop-blur-2xl ${
                isDanger
                  ? 'border-[rgba(239,68,68,0.38)]'
                  : 'border-[rgba(34,197,94,0.35)]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`grid h-[25px] w-[25px] shrink-0 place-items-center rounded-full ${
                  isDanger
                    ? 'bg-[rgba(239,68,68,0.14)] text-[#dc2626]'
                    : 'bg-[rgba(34,197,94,0.14)] text-[#16834a]'
                }`}
              >
                {isDanger ? <Trash2 className="h-4 w-4" strokeWidth={2} /> : <Check className="h-4 w-4" strokeWidth={2} />}
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <strong className="text-[0.84rem] font-semibold">{toast.title}</strong>
                <span className="break-words text-[0.78rem] leading-[1.45] text-secondary">
                  {toast.message}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="grid h-[26px] w-[26px] shrink-0 cursor-pointer place-items-center rounded-[7px] text-secondary transition-colors hover:bg-subtle hover:text-primary"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
