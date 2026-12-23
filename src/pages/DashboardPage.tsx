import { LayoutGrid, List, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LinkCard } from '../components/LinkCard';
import { LinkModal } from '../components/LinkModal';
import { Sidebar } from '../components/Sidebar';
import { StatsGrid } from '../components/StatsGrid';
import { ToastRegion } from '../components/ToastRegion';
import { Topbar } from '../components/Topbar';
import { StaggerContainer, StaggerItem } from '../components/motion/Stagger';
import { INITIAL_LINKS, normalizeUrl } from '../data/initialLinks';
import type {
  ConfirmOptions,
  FilterType,
  LinkFormValues,
  LinkItem,
  ToastItem,
  ToastVariant,
  ViewMode,
} from '../types/link';

interface DashboardPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

const FILTER_TITLES: Record<FilterType, string> = {
  all: 'All Links',
  favorites: 'Favorites',
  unread: 'Unread',
};

const FILTER_PILLS: { id: FilterType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'unread', label: 'Unread' },
];

export function DashboardPage({ isDark, onToggleTheme }: DashboardPageProps) {
  const navigate = useNavigate();
  const [links, setLinks] = useState<LinkItem[]>(INITIAL_LINKS);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    document.title = 'LinkPocket — Dashboard';
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, message: string, variant: ToastVariant = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, message, variant }]);
      const timerId = window.setTimeout(() => dismissToast(id), 4200);
      toastTimersRef.current.set(id, timerId);
    },
    [dismissToast]
  );

  const requestConfirmation = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setPendingConfirm({ options, resolve });
    });
  }, []);

  const handleConfirmResolve = (confirmed: boolean) => {
    if (!pendingConfirm) return;
    const { resolve } = pendingConfirm;
    setPendingConfirm(null);
    resolve(confirmed);
  };

  const counts = useMemo<Record<FilterType, number>>(
    () => ({
      all: links.length,
      favorites: links.filter((l) => l.isFavorite).length,
      unread: links.filter((l) => l.isUnread).length,
    }),
    [links]
  );

  const tags = useMemo(
    () => Array.from(new Set(links.map((l) => l.tag).filter((t): t is string => Boolean(t)))).sort(),
    [links]
  );

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return links.filter((l) => {
      if (selectedTag && l.tag !== selectedTag) return false;
      if (!selectedTag) {
        if (activeFilter === 'favorites' && !l.isFavorite) return false;
        if (activeFilter === 'unread' && !l.isUnread) return false;
      }
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.url.toLowerCase().includes(q) ||
        (l.tag?.toLowerCase().includes(q) ?? false) ||
        (l.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [links, selectedTag, activeFilter, searchQuery]);

  const handleSelectFilter = (filter: FilterType) => {
    setActiveFilter(filter);
    setSelectedTag(null);
  };

  const handleSelectTag = (tag: string) => {
    setSelectedTag((prev) => (prev === tag ? null : tag));
  };

  const handleOpenAdd = () => {
    setEditingLink(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (link: LinkItem) => {
    setEditingLink(link);
    setIsModalOpen(true);
  };

  const handleModalSubmit = (values: LinkFormValues) => {
    const url = normalizeUrl(values.url);
    const nextTitle = values.title.trim() || url;
    const tag = values.tag.trim() || undefined;
    const description = values.description.trim() || undefined;

    if (editingLink) {
      setLinks((prev) =>
        prev.map((item) =>
          item.id === editingLink.id
            ? { ...item, title: nextTitle, url, tag, description }
            : item
        )
      );
      showToast('Link updated', `${nextTitle} was saved.`);
    } else {
      const newLink: LinkItem = {
        id: String(Date.now()),
        title: nextTitle,
        url,
        tag,
        description,
        isFavorite: false,
        isUnread: true,
      };
      setLinks((prev) => [newLink, ...prev]);
      showToast('Link created', `${nextTitle} was added to your library.`);
    }

    setEditingLink(null);
    setIsModalOpen(false);
  };

  const handleToggleFavorite = (id: string) => {
    setLinks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isFavorite: !item.isFavorite } : item))
    );
  };

  const handleDeleteLink = async (link: LinkItem) => {
    const confirmed = await requestConfirmation({
      title: `Delete "${link.title}"?`,
      message: 'This link will be removed from your library.',
      acceptLabel: 'Delete link',
    });
    if (!confirmed) return;

    setLinks((prev) => prev.filter((item) => item.id !== link.id));
    showToast('Link deleted', `${link.title} was removed.`, 'danger');
  };

  const handleSignOut = async () => {
    const confirmed = await requestConfirmation({
      title: 'Sign out?',
      message: 'You will be returned to the sign-in screen.',
      acceptLabel: 'Sign out',
    });
    if (confirmed) navigate('/');
  };

  const viewTitle = selectedTag || FILTER_TITLES[activeFilter];
  const savedLabel = `${filteredLinks.length} ${
    filteredLinks.length === 1 ? 'saved link' : 'saved links'
  }`;

  return (
    <div className="flex min-h-screen">
      <Sidebar
        activeFilter={activeFilter}
        selectedTag={selectedTag}
        tags={tags}
        counts={counts}
        onSelectFilter={handleSelectFilter}
        onSelectTag={handleSelectTag}
        onSignOut={handleSignOut}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchInputRef={searchInputRef}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          onSignOut={handleSignOut}
        />

        <main className="mx-auto flex w-full max-w-[1180px] flex-col px-[var(--content-gutter)] pt-[clamp(1.6rem,3vw,2.5rem)] pb-8">
          <StaggerContainer className="flex flex-col gap-[1.35rem]">
            {/* Stage 1: Page Header */}
            <StaggerItem>
              <div className="flex flex-col items-start justify-between gap-4 min-[441px]:flex-row min-[441px]:items-center">
                <div>
                  <h1 className="text-[clamp(1.65rem,3vw,2rem)] font-semibold tracking-[-0.04em]">
                    {viewTitle}
                  </h1>
                  <p className="mt-[0.35rem] text-sm text-secondary">{savedLabel}</p>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-[0.65rem] self-stretch min-[441px]:justify-start min-[441px]:self-auto">
                  <div className="inline-flex rounded-[9px] bg-subtle p-[3px]">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      className={`inline-flex cursor-pointer items-center gap-[0.38rem] rounded-[7px] px-[0.48rem] py-[0.38rem] text-xs font-medium transition-colors min-[441px]:px-[0.65rem] ${
                        viewMode === 'grid'
                          ? 'bg-surface text-primary shadow-[0_1px_3px_rgba(0,0,0,0.12)]'
                          : 'bg-transparent text-secondary hover:text-primary'
                      }`}
                    >
                      <LayoutGrid
                        className="hidden h-3.5 w-3.5 shrink-0 min-[441px]:block"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <span>Grid</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className={`inline-flex cursor-pointer items-center gap-[0.38rem] rounded-[7px] px-[0.48rem] py-[0.38rem] text-xs font-medium transition-colors min-[441px]:px-[0.65rem] ${
                        viewMode === 'list'
                          ? 'bg-surface text-primary shadow-[0_1px_3px_rgba(0,0,0,0.12)]'
                          : 'bg-transparent text-secondary hover:text-primary'
                      }`}
                    >
                      <List
                        className="hidden h-3.5 w-3.5 shrink-0 min-[441px]:block"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <span>List</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenAdd}
                    className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-[0.4rem] rounded-[10px] bg-accent px-[0.85rem] text-sm font-semibold whitespace-nowrap text-white shadow-[0_2px_5px_rgba(0,122,255,0.18)] transition-all hover:bg-accent-hover active:scale-[0.97]"
                  >
                    <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>Add Link</span>
                  </button>
                </div>
              </div>
            </StaggerItem>

            {/* Stage 2: Stats Grid */}
            <StaggerItem>
              <StatsGrid
                total={counts.all}
                favorites={counts.favorites}
                unread={counts.unread}
              />
            </StaggerItem>

            {/* Stage 3: Filter Bar */}
            <StaggerItem>
              <div className="flex flex-wrap items-center gap-2">
                {FILTER_PILLS.map((pill) => {
                  const isActive = activeFilter === pill.id && !selectedTag;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => handleSelectFilter(pill.id)}
                      className={`cursor-pointer rounded-full border px-3.5 py-[0.4rem] text-xs font-medium transition-all active:scale-[0.97] ${
                        isActive
                          ? 'border-primary bg-primary text-surface'
                          : 'border-border bg-surface text-secondary hover:bg-subtle hover:text-primary'
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
                {tags.map((tag) => {
                  const isActive = selectedTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleSelectTag(tag)}
                      className={`cursor-pointer rounded-full border px-3.5 py-[0.4rem] text-xs font-medium transition-all active:scale-[0.97] ${
                        isActive
                          ? 'border-primary bg-primary text-surface'
                          : 'border-border bg-surface text-secondary hover:bg-subtle hover:text-primary'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </StaggerItem>

            {/* Stage 4: Links Surface (no per-card StaggerItem to avoid layout jitter) */}
            <StaggerItem>
              {filteredLinks.length === 0 ? (
                <div
                  style={{ boxShadow: 'var(--shadow-card)' }}
                  className="rounded-[15px] border border-border bg-surface p-12 text-center text-secondary"
                >
                  No links found.
                </div>
              ) : (
                <div
                  className={
                    viewMode === 'grid'
                      ? 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,250px),1fr))] gap-[0.85rem] md:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]'
                      : 'flex flex-col gap-2.5'
                  }
                >
                  {filteredLinks.map((link) => (
                    <LinkCard
                      key={link.id}
                      link={link}
                      onToggleFavorite={handleToggleFavorite}
                      onEdit={handleOpenEdit}
                      onDelete={handleDeleteLink}
                    />
                  ))}
                </div>
              )}
            </StaggerItem>
          </StaggerContainer>
        </main>
      </div>

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />

      <LinkModal
        isOpen={isModalOpen}
        editingLink={editingLink}
        onClose={() => {
          setIsModalOpen(false);
          setEditingLink(null);
        }}
        onSubmit={handleModalSubmit}
      />

      <ConfirmDialog
        options={pendingConfirm?.options ?? null}
        onResolve={handleConfirmResolve}
      />
    </div>
  );
}
