import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Search, Sun, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AMBATUBAZZ_EASE } from './motion/Stagger';

interface TopbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  isDark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
}

export function Topbar({
  searchQuery,
  onSearchChange,
  searchInputRef,
  isDark,
  onToggleTheme,
  onSignOut,
}: TopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const profileControlRef = useRef<HTMLDivElement>(null);
  const profileToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileControlRef.current && !profileControlRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        profileToggleRef.current?.focus();
      }
    };
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header
      style={{
        background: isDark
          ? 'rgba(28, 28, 30, 0.9)'
          : 'linear-gradient(180deg, color-mix(in srgb, var(--bg-surface) 90%, transparent), color-mix(in srgb, var(--bg-canvas) 86%, transparent))',
        boxShadow: isDark
          ? '0 1px 0 rgba(255, 255, 255, 0.04) inset'
          : '0 1px 0 rgba(255, 255, 255, 0.48) inset',
      }}
      className="glass-surface sticky top-0 z-20 flex h-[62px] items-center justify-between gap-[0.65rem] border-b border-border px-3 backdrop-blur-[20px] backdrop-saturate-[1.35] sm:h-[68px] sm:gap-[1.4rem] sm:px-[var(--content-gutter)] md:pl-[max(var(--content-gutter),calc((100%-1180px)/2+var(--content-gutter)))]"
    >
      <div className="relative min-w-0 flex-1 max-w-[520px]">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-[17px] w-[17px] -translate-y-1/2 text-secondary"
          strokeWidth={1.8}
          aria-hidden="true"
        />
        <input
          ref={searchInputRef}
          type="text"
          aria-label="Search saved links"
          placeholder="Search your library"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{
            background: 'color-mix(in srgb, var(--bg-surface) 90%, var(--bg-subtle))',
          }}
          className="min-h-[38px] w-full rounded-[12px] border border-border pr-3 pl-9 text-[0.78rem] text-primary shadow-[0_1px_2px_rgba(20,20,30,0.035)] outline-none transition-all focus:border-accent/60 focus:bg-surface focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_13%,transparent),0_2px_5px_rgba(20,20,30,0.04)] sm:min-h-[42px] sm:pr-[4.1rem] sm:text-[0.875rem]"
        />
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 items-center gap-[0.18rem] rounded-[6px] border border-border bg-subtle px-[0.4rem] py-[0.17rem] text-[0.68rem] leading-[1.2] font-medium text-secondary min-[441px]:inline-flex"
        >
          <span className="text-[0.78rem]">⌘</span>
          <span>K</span>
        </kbd>
      </div>

      <div className="flex items-center gap-[0.35rem] sm:gap-[0.7rem]">
        <button
          type="button"
          onClick={onToggleTheme}
          title="Toggle Light/Dark Mode"
          aria-label="Toggle light or dark appearance"
          className="grid h-9 w-9 cursor-pointer place-items-center rounded-[10px] border border-border bg-surface text-secondary shadow-[0_1px_2px_rgba(20,20,30,0.035)] transition-all hover:bg-subtle hover:text-primary active:scale-[0.97] sm:h-10 sm:w-10"
        >
          {isDark ? (
            <Sun className="h-4 w-4 text-[#fbbf24]" strokeWidth={1.8} />
          ) : (
            <Moon className="h-4 w-4" strokeWidth={1.8} />
          )}
        </button>

        <div ref={profileControlRef} className="relative">
          <button
            ref={profileToggleRef}
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Open user menu"
            aria-haspopup="true"
            aria-expanded={menuOpen}
            style={
              menuOpen
                ? {
                    background: 'color-mix(in srgb, var(--accent) 9%, var(--bg-surface))',
                    color: 'var(--accent)',
                  }
                : undefined
            }
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-[10px] border border-border bg-surface text-primary shadow-[0_1px_2px_rgba(20,20,30,0.035)] transition-all hover:bg-subtle active:scale-[0.97] sm:h-10 sm:w-10"
          >
            <User className="h-[18px] w-[18px]" strokeWidth={1.7} aria-hidden="true" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.2, ease: AMBATUBAZZ_EASE }}
                style={{ boxShadow: 'var(--shadow-modal)' }}
                className="glass-surface absolute top-[calc(100%+10px)] right-0 z-30 w-[208px] origin-top-right rounded-[13px] border border-border bg-surface p-2 text-primary"
              >
                <div className="grid gap-[0.18rem] px-[0.6rem] pt-[0.55rem] pb-[0.7rem]">
                  <span className="text-[0.72rem] text-secondary">Workspace</span>
                  <strong className="text-[0.86rem] font-semibold">Personal</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="block w-full cursor-pointer rounded-b-[8px] border-t border-border bg-transparent px-[0.6rem] py-[0.55rem] text-left text-[0.82rem] text-[#d92d20] transition-colors hover:bg-[#d92d20]/[0.08]"
                >
                  Sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
