import { useNavigate } from "react-router-dom";
import { LinkFilter } from "../types";

interface SidebarProps {
  activeFilter: LinkFilter;
  onFilterChange: (filter: LinkFilter) => void;
  selectedTag: string | null;
  onTagChange: (tag: string | null) => void;
  tags: string[];
  counts: Record<LinkFilter, number>;
  isOpen: boolean;
  onClose: () => void;
}

const NAV_ITEMS: { id: LinkFilter; label: string; icon: string }[] = [
  { id: "all", label: "All Links", icon: "grid" },
  { id: "favorites", label: "Favorites", icon: "star" },
  { id: "unread", label: "Unread", icon: "bookmark" },
];

function NavIcon({ name, active }: { name: string; active: boolean }) {
  const cls = `w-4 h-4 ${active ? "text-[#0071E3]" : "text-[#6E6E73]"}`;
  if (name === "star") {
    return (
      <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
      </svg>
    );
  }
  if (name === "bookmark") {
    return (
      <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
      </svg>
    );
  }
  return (
    <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
    </svg>
  );
}

export default function Sidebar({
  activeFilter,
  onFilterChange,
  selectedTag,
  onTagChange,
  tags,
  counts,
  isOpen,
  onClose,
}: SidebarProps) {
  const navigate = useNavigate();

  const content = (
    <aside className="w-64 h-full bg-[#FBFBFD] border-r border-[#E5E5EA] flex flex-col justify-between select-none">
      <div className="p-4 space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white border border-[#E5E5EA] shadow-2xs flex items-center justify-center">
              <svg
                className="w-4 h-4 text-[#0071E3]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                />
              </svg>
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-[#1D1D1F]">
              LinkPocket
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1 text-[#6E6E73] hover:text-[#1D1D1F]"
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        {/* Library */}
        <div>
          <p className="px-2.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73]">
            Library
          </p>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeFilter === item.id && !selectedTag;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onFilterChange(item.id);
                    onTagChange(null);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[10px] text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "bg-white text-[#1D1D1F] shadow-2xs border border-[#E5E5EA]"
                      : "text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.03]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <NavIcon name={item.icon} active={isActive} />
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`text-xs tabular-nums ${
                      isActive ? "text-[#0071E3] font-semibold" : "text-[#6E6E73]/80"
                    }`}
                  >
                    {counts[item.id]}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Collections / Tags */}
        {tags.length > 0 && (
          <div>
            <p className="px-2.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73]">
              Collections
            </p>
            <div className="space-y-1">
              {tags.map((tag) => {
                const isActive = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      onTagChange(isActive ? null : tag);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[10px] text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-white text-[#1D1D1F] shadow-2xs border border-[#E5E5EA]"
                        : "text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.03]"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-[#0071E3]/70" />
                    <span className="truncate">{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-[#E5E5EA]">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[10px] text-sm font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.03] transition-colors cursor-pointer"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"
            />
          </svg>
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <div className="hidden lg:block shrink-0">{content}</div>

      {/* Mobile drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex bg-black/25 backdrop-blur-xs"
          onClick={onClose}
        >
          <div onClick={(e) => e.stopPropagation()}>{content}</div>
        </div>
      )}
    </>
  );
}
