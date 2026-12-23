import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ConfirmOptions } from '../types/link';
import { AMBATUBAZZ_EASE } from './motion/Stagger';

interface ConfirmDialogProps {
  options: ConfirmOptions | null;
  onResolve: (confirmed: boolean) => void;
}

export function ConfirmDialog({ options, onResolve }: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const acceptRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (options) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      const timer = requestAnimationFrame(() => cancelRef.current?.focus());
      return () => cancelAnimationFrame(timer);
    }
    if (returnFocusRef.current?.isConnected) {
      returnFocusRef.current.focus();
    }
    returnFocusRef.current = null;
  }, [options]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onResolve(false);
    } else if (event.key === 'Tab') {
      const active = document.activeElement;
      if (event.shiftKey && active === cancelRef.current) {
        event.preventDefault();
        acceptRef.current?.focus();
      } else if (!event.shiftKey && active === acceptRef.current) {
        event.preventDefault();
        cancelRef.current?.focus();
      }
    }
  };

  return (
    <AnimatePresence>
      {options && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onResolve(false);
          }}
          className="glass-surface fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(17,19,24,0.53)] p-4 backdrop-blur-[12px] backdrop-saturate-[0.82]"
        >
          <motion.section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            aria-describedby="confirmation-message"
            onKeyDown={handleKeyDown}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22, ease: AMBATUBAZZ_EASE }}
            style={{
              borderColor: 'color-mix(in srgb, var(--border) 72%, var(--text-primary))',
              boxShadow: '0 28px 90px rgba(0, 0, 0, 0.28), 0 5px 18px rgba(0, 0, 0, 0.12)',
            }}
            className="w-[min(420px,calc(100vw-2rem))] rounded-[18px] border bg-surface p-5 text-primary sm:rounded-[22px] sm:p-6"
          >
            <div
              aria-hidden="true"
              style={{
                background: 'color-mix(in srgb, #f04438 14%, var(--bg-surface))',
                borderColor: 'color-mix(in srgb, #f04438 16%, transparent)',
              }}
              className="mb-4 grid h-[46px] w-[46px] place-items-center rounded-[15px] border text-[#c92a20]"
            >
              <AlertTriangle className="h-[22px] w-[22px]" strokeWidth={1.8} />
            </div>

            <h2 id="confirmation-title" className="text-[1.16rem] font-semibold tracking-[-0.025em]">
              {options.title}
            </h2>
            <p
              id="confirmation-message"
              className="mt-2 max-w-[34rem] break-words text-[0.9rem] leading-[1.55] text-secondary"
            >
              {options.message}
            </p>

            <div className="mt-6 flex flex-col-reverse justify-end gap-2.5 sm:flex-row">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => onResolve(false)}
                className="min-h-10 w-full cursor-pointer rounded-[11px] border border-border bg-subtle px-4 text-[0.875rem] font-medium text-primary transition-colors hover:brightness-95 sm:w-auto"
              >
                Cancel
              </button>
              <button
                ref={acceptRef}
                type="button"
                onClick={() => onResolve(true)}
                className="min-h-10 w-full cursor-pointer rounded-[11px] bg-[#d92d20] px-4 text-[0.84rem] font-semibold text-white shadow-[0_3px_9px_rgba(217,45,32,0.2)] transition-all hover:bg-[#b42318] active:scale-[0.97] sm:w-auto"
              >
                {options.acceptLabel}
              </button>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
