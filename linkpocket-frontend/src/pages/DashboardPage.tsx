import { useMemo, useState } from "react";
import Sidebar from "../components/Sidebar";
import LinkCard from "../components/LinkCard";
import Modal from "../components/Modal";
import LinkForm from "../components/LinkForm";
import ConfirmDialog from "../components/ConfirmDialog";
import { LinkFilter, LinkItem } from "../types";

const INITIAL_LINKS: LinkItem[] = [
  {
    id: "1",
    title: "Apple Human Interface Guidelines",
    url: "https://developer.apple.com/design/human-interface-guidelines/",
    tag: "Design",
    isFavorite: true,
    isUnread: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: "2",
    title: "Tailwind CSS Documentation",
    url: "https://tailwindcss.com/docs",
    tag: "Docs",
    isFavorite: false,
    isUnread: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: "3",
    title: "React 19 Release Notes",
    url: "https://react.dev/blog",
    tag: "Reading",
    isFavorite: true,
    isUnread: true,
    createdAt: new Date().toISOString(),
  },
];

const VIEW_TITLES: Record<LinkFilter, string> = {
  all: "All Links",
  favorites: "Favorites",
  unread: "Unread",
};

export default function DashboardPage() {
  const [links, setLinks] = useState<LinkItem[]>(INITIAL_LINKS);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<LinkFilter>("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: links.length,
      favorites: links.filter((l) => l.isFavorite).length,
      unread: links.filter((l) => l.isUnread).length,
    }),
    [links]
  );

  const tags = useMemo(() => {
    const set = new Set<string>();
    links.forEach((l) => {
      if (l.tag) set.add(l.tag);
    });
    return Array.from(set).sort();
  }, [links]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return links.filter((link) => {
      if (selectedTag) {
        if (link.tag !== selectedTag) return false;
      } else {
        if (activeFilter === "favorites" && !link.isFavorite) return false;
        if (activeFilter === "unread" && !link.isUnread) return false;
      }
      if (!q) return true;
      return (
        link.title.toLowerCase().includes(q) ||
        link.url.toLowerCase().includes(q) ||
        (link.tag?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [links, activeFilter, selectedTag, searchQuery]);

  const handleAddLink = (data: { title: string; url: string; tag?: string }) => {
    const newLink: LinkItem = {
      id: crypto.randomUUID(),
      title: data.title,
      url: data.url,
      tag: data.tag,
      isFavorite: false,
      isUnread: true,
      createdAt: new Date().toISOString(),
    };
    setLinks((prev) => [newLink, ...prev]);
    setIsAddOpen(false);
  };

  const handleToggleFavorite = (id: string) => {
    setLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, isFavorite: !l.isFavorite } : l))
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteId) return;
    setLinks((prev) => prev.filter((l) => l.id !== deleteId));
    setDeleteId(null);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] flex">
      <Sidebar
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        selectedTag={selectedTag}
        onTagChange={setSelectedTag}
        tags={tags}
        counts={counts}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-[#E5E5EA]">
          <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]"
                aria-label="Open sidebar"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
              </button>

              <div className="relative flex-1">
                <svg
                  className="w-4 h-4 text-[#6E6E73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
                  />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search saved links..."
                  className="w-full pl-9 pr-4 py-2 text-sm bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15 rounded-[10px] text-[#1D1D1F] placeholder-[#6E6E73] focus:outline-none transition"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0071E3] hover:bg-[#0077ED] text-white text-sm font-medium rounded-[10px] shadow-2xs transition-colors cursor-pointer shrink-0"
            >
              <span className="text-base leading-none">+</span>
              <span>Add Link</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
          {/* Page Header + View Toggle */}
          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#1D1D1F]">
                {selectedTag ? selectedTag : VIEW_TITLES[activeFilter]}
              </h1>
              <p className="text-sm text-[#6E6E73] mt-0.5">
                {filteredLinks.length}{" "}
                {filteredLinks.length === 1 ? "saved link" : "saved links"}
              </p>
            </div>

            <div className="inline-flex bg-white border border-[#E5E5EA] p-1 rounded-[10px]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`px-3 py-1 text-xs font-medium rounded-[7px] transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-[#F5F5F7] text-[#1D1D1F]"
                    : "text-[#6E6E73] hover:text-[#1D1D1F]"
                }`}
              >
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`px-3 py-1 text-xs font-medium rounded-[7px] transition-colors cursor-pointer ${
                  viewMode === "list"
                    ? "bg-[#F5F5F7] text-[#1D1D1F]"
                    : "text-[#6E6E73] hover:text-[#1D1D1F]"
                }`}
              >
                List
              </button>
            </div>
          </div>

          {/* Quick Stats Strip */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl border border-[#E5E5EA] p-4">
              <p className="text-xs font-medium text-[#6E6E73]">Total Saved</p>
              <p className="text-2xl font-semibold text-[#1D1D1F] mt-1 tabular-nums">
                {counts.all}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E5E5EA] p-4">
              <p className="text-xs font-medium text-[#6E6E73]">Favorites</p>
              <p className="text-2xl font-semibold text-[#1D1D1F] mt-1 tabular-nums">
                {counts.favorites}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E5E5EA] p-4">
              <p className="text-xs font-medium text-[#6E6E73]">Unread</p>
              <p className="text-2xl font-semibold text-[#1D1D1F] mt-1 tabular-nums">
                {counts.unread}
              </p>
            </div>
          </div>

          {/* Links Grid / List */}
          {filteredLinks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E5EA] p-12 text-center">
              <p className="text-base font-medium text-[#1D1D1F]">
                No links found
              </p>
              <p className="text-sm text-[#6E6E73] mt-1 mb-5">
                {links.length === 0
                  ? "Save your first link to get started."
                  : "Try adjusting your search or filter."}
              </p>
              <button
                type="button"
                onClick={() => setIsAddOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0071E3] hover:bg-[#0077ED] text-white text-sm font-medium rounded-[10px] transition-colors cursor-pointer"
              >
                + Add your first link
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredLinks.map((link) => (
                <LinkCard
                  key={link.id}
                  link={link}
                  viewMode="grid"
                  onToggleFavorite={handleToggleFavorite}
                  onDelete={(id) => setDeleteId(id)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredLinks.map((link) => (
                <LinkCard
                  key={link.id}
                  link={link}
                  viewMode="list"
                  onToggleFavorite={handleToggleFavorite}
                  onDelete={(id) => setDeleteId(id)}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Add Link"
      >
        <LinkForm
          onSubmit={handleAddLink}
          onCancel={() => setIsAddOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        title="Delete Link"
        message="Are you sure you want to remove this saved link?"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
