import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { LinkFormValues, LinkItem } from '../types/link';
import { AMBATUBAZZ_EASE } from './motion/Stagger';

interface LinkModalProps {
  isOpen: boolean;
  editingLink: LinkItem | null;
  onClose: () => void;
  onSubmit: (values: LinkFormValues) => void;
}

const EMPTY_VALUES: LinkFormValues = {
  url: '',
  title: '',
  tag: '',
  description: '',
};

export function LinkModal({ isOpen, editingLink, onClose, onSubmit }: LinkModalProps) {
  const [values, setValues] = useState<LinkFormValues>(EMPTY_VALUES);
  const urlInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setValues(
      editingLink
        ? {
            url: editingLink.url,
            title: editingLink.title,
            tag: editingLink.tag ?? '',
            description: editingLink.description ?? '',
          }
        : EMPTY_VALUES
    );
    const frame = requestAnimationFrame(() => urlInputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isOpen, editingLink]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values.url.trim()) return;
    onSubmit(values);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="glass-surface fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[10px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="link-modal-title"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22, ease: AMBATUBAZZ_EASE }}
            style={{ boxShadow: 'var(--shadow-modal)' }}
            className="max-h-[calc(100svh-2rem)] w-full max-w-[420px] overflow-y-auto rounded-[18px] border border-border bg-surface p-6 text-primary"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="link-modal-title" className="text-[1.1rem] font-semibold">
                {editingLink ? 'Edit Link' : 'Add Link'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[7px] text-secondary transition-colors hover:bg-subtle hover:text-primary active:scale-[0.97]"
              >
                <X className="h-[17px] w-[17px]" strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label
                  htmlFor="link-url"
                  className="mb-1.5 block text-xs font-medium text-secondary"
                >
                  URL
                </label>
                <input
                  ref={urlInputRef}
                  id="link-url"
                  type="text"
                  required
                  placeholder="https://apple.com"
                  value={values.url}
                  onChange={(e) => setValues((v) => ({ ...v, url: e.target.value }))}
                  className="w-full rounded-[12px] border border-border bg-subtle px-3.5 py-2.5 text-[0.875rem] text-primary outline-none transition-all focus:border-accent focus:bg-surface focus:shadow-[0_0_0_3px_rgba(0,113,227,0.16)]"
                />
              </div>

              <div className="mb-4">
                <label
                  htmlFor="link-title"
                  className="mb-1.5 block text-xs font-medium text-secondary"
                >
                  Title
                </label>
                <input
                  id="link-title"
                  type="text"
                  placeholder="Apple Design Resources"
                  value={values.title}
                  onChange={(e) => setValues((v) => ({ ...v, title: e.target.value }))}
                  className="w-full rounded-[12px] border border-border bg-subtle px-3.5 py-2.5 text-[0.875rem] text-primary outline-none transition-all focus:border-accent focus:bg-surface focus:shadow-[0_0_0_3px_rgba(0,113,227,0.16)]"
                />
              </div>

              <div className="mb-4">
                <label
                  htmlFor="link-tag"
                  className="mb-1.5 block text-xs font-medium text-secondary"
                >
                  Tag (optional)
                </label>
                <input
                  id="link-tag"
                  type="text"
                  placeholder="Design, Docs, Reading"
                  value={values.tag}
                  onChange={(e) => setValues((v) => ({ ...v, tag: e.target.value }))}
                  className="w-full rounded-[12px] border border-border bg-subtle px-3.5 py-2.5 text-[0.875rem] text-primary outline-none transition-all focus:border-accent focus:bg-surface focus:shadow-[0_0_0_3px_rgba(0,113,227,0.16)]"
                />
              </div>

              <div className="mb-4">
                <label
                  htmlFor="link-description"
                  className="mb-1.5 block text-xs font-medium text-secondary"
                >
                  Description (optional)
                </label>
                <textarea
                  id="link-description"
                  rows={3}
                  placeholder="Add a note about why you saved this link"
                  value={values.description}
                  onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
                  className="min-h-[5.5rem] w-full resize-y rounded-[12px] border border-border bg-subtle px-3.5 py-[0.7rem] text-[0.875rem] leading-normal text-primary outline-none transition-all focus:border-accent focus:bg-surface focus:shadow-[0_0_0_3px_rgba(0,113,227,0.16)]"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-[10px] bg-subtle px-4 py-[0.55rem] text-[0.875rem] font-medium text-primary transition-colors hover:brightness-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-[10px] bg-accent px-4 text-[0.875rem] font-semibold text-white shadow-[0_2px_5px_rgba(0,122,255,0.18)] transition-all hover:bg-accent-hover active:scale-[0.97]"
                >
                  {editingLink ? 'Save Changes' : 'Save Link'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
