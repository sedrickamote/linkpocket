import { Bookmark, LayoutGrid, Link2, LogOut, Star, Tag } from 'lucide-react';
import type { FilterType } from '../types/link';

interface SidebarProps {
  activeFilter: FilterType;
  selectedTag: string | null;
  tags: string[];
  counts: Record<FilterType, number>;
  onSelectFilter: (filter: FilterType) => void;
  onSelectTag: (tag: string) => void;
  onSignOut: () => void;
}

const LIBRARY_NAV: { id: FilterType; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'all', label: 'All Links', icon: LayoutGrid },
  { id: 'favorites', label: 'Favorites', icon: Star },
  { id: 'unread', label: 'Unread', icon: Bookmark },
];

export function Sidebar({
  activeFilter,
  selectedTag,
  tags,
  counts,
  onSelectFilter,
  onSelectTag,
  onSignOut,
}: SidebarProps) {
  return (
    <aside
      style={{
        background: 'color-mix(in srgb, var(--bg-sidebar) 96%, var(--bg-canvas))',
      }}
      className="glass-surface sidebar-scroll sticky top-0 hidden h-dvh w-[258px] shrink-0 flex-col justify-between self-start overflow-y-auto border-r border-border px-3 pt-[1.1rem] pb-4 backdrop-blur-2xl backdrop-saturate-150 md:flex"
    >
      <div className="flex-1">
        <div className="mb-[1.35rem] flex items-center gap-3 border-b border-border px-2.5 pt-[0.15rem] pb-[1.2rem]">
          <div
            style={{
              background: 'linear-gradient(145deg, #43a5ff, #007aff)',
              boxShadow: '0 4px 12px color-mix(in srgb, var(--accent) 22%, transparent)',
            }}
            className="flex h-9 w-9 items-center justify-center rounded-[11px] text-white"
          >
            <Link2 className="h-4 w-4" strokeWidth={2} />
          </div>
          <div>
            <strong className="block text-[0.94rem] leading-[1.1] tracking-[-0.025em]">
              LinkPocket
            </strong>
            <span className="mt-[0.18rem] block text-[0.72rem] text-secondary">
              Personal Library
            </span>
          </div>
        </div>

        <p
          style={{
            color: 'color-mix(in srgb, var(--text-secondary) 82%, var(--text-primary))',
          }}
          className="mt-3.5 mb-[0.55rem] px-[0.72rem] text-[0.68rem] font-semibold uppercase tracking-[0.055em]"
        >
          Library
        </p>
        <nav className="mb-[1.2rem] flex flex-col gap-[0.22rem]" aria-label="Library navigation">
          {LIBRARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activeFilter === item.id && !selectedTag;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectFilter(item.id)}
                style={
                  isActive
                    ? {
                        background: 'color-mix(in srgb, var(--accent) 12%, var(--bg-surface))',
                        boxShadow:
                          'inset 0 0 0 1px color-mix(in srgb, var(--accent) 9%, transparent)',
                      }
                    : undefined
                }
                className={`relative flex min-h-[41px] w-full cursor-pointer items-center justify-between rounded-[11px] px-[0.68rem] py-[0.45rem] text-[0.84rem] transition-colors active:scale-[0.97] ${
                  isActive
                    ? 'font-semibold text-accent'
                    : 'font-medium text-secondary hover:bg-primary/[0.05] hover:text-primary'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-[9px] bottom-[9px] -left-3 w-[3px] rounded-r bg-accent"
                  />
                )}
                <span className="flex min-w-0 items-center gap-[0.65rem]">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'opacity-100' : 'opacity-[0.82]'}`}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>
                <span
                  style={
                    isActive
                      ? { background: 'color-mix(in srgb, var(--accent) 12%, transparent)' }
                      : undefined
                  }
                  className="min-w-[1.3rem] rounded-full px-[0.38rem] py-[0.12rem] text-center text-[0.69rem]"
                >
                  {counts[item.id]}
                </span>
              </button>
            );
          })}
        </nav>

        <p
          style={{
            color: 'color-mix(in srgb, var(--text-secondary) 82%, var(--text-primary))',
          }}
          className="mt-3.5 mb-[0.55rem] px-[0.72rem] text-[0.68rem] font-semibold uppercase tracking-[0.055em]"
        >
          Collections
        </p>
        <div className="mb-[1.2rem] flex flex-col gap-[0.22rem]">
          {tags.map((tag) => {
            const isActive = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(tag)}
                style={
                  isActive
                    ? {
                        background: 'color-mix(in srgb, var(--accent) 12%, var(--bg-surface))',
                        boxShadow:
                          'inset 0 0 0 1px color-mix(in srgb, var(--accent) 9%, transparent)',
                      }
                    : undefined
                }
                className={`relative flex min-h-[41px] w-full cursor-pointer items-center justify-between rounded-[11px] px-[0.68rem] py-[0.45rem] text-[0.84rem] transition-colors active:scale-[0.97] ${
                  isActive
                    ? 'font-semibold text-accent'
                    : 'font-medium text-secondary hover:bg-primary/[0.05] hover:text-primary'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-[9px] bottom-[9px] -left-3 w-[3px] rounded-r bg-accent"
                  />
                )}
                <span className="flex min-w-0 items-center gap-[0.65rem] truncate">
                  <Tag
                    className={`h-4 w-4 shrink-0 ${isActive ? 'opacity-100' : 'opacity-[0.82]'}`}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span className="truncate">{tag}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        style={{
          borderTopColor: 'color-mix(in srgb, var(--border) 78%, var(--text-secondary))',
        }}
        className="mt-auto shrink-0 border-t px-[0.15rem] pt-[0.8rem]"
      >
        <button
          type="button"
          onClick={onSignOut}
          className="group flex min-h-[44px] w-full cursor-pointer items-center gap-[0.72rem] rounded-[11px] border border-transparent px-[0.65rem] py-[0.45rem] text-left text-[0.84rem] font-medium text-primary transition-colors hover:border-[rgba(217,45,32,0.14)] hover:bg-[#d92d20]/[0.07] hover:text-[#c1271d]"
        >
          <span
            style={{
              background: 'color-mix(in srgb, #d92d20 10%, var(--bg-surface))',
            }}
            className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[9px] text-[#c9362b]"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
