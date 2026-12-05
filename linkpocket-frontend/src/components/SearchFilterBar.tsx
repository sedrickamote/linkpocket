import { LinkFilter } from "../types";

interface SearchFilterBarProps {
  activeFilter: LinkFilter;
  onFilterChange: (filter: LinkFilter) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  counts: Record<LinkFilter, number>;
}

const FILTERS: { id: LinkFilter; label: string }[] = [
  { id: "all", label: "All Links" },
  { id: "favorites", label: "Favorites" },
  { id: "unread", label: "Unread" },
];

export default function SearchFilterBar({
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  counts,
}: SearchFilterBarProps) {
  return (
    <div className="space-y-3">
      {/* Mobile Search */}
      <div className="sm:hidden relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search saved links..."
          className="w-full px-3.5 py-2 text-sm bg-white border border-[#E5E5EA] rounded-[10px] text-[#1D1D1F] placeholder-[#6E6E73] focus:outline-none focus:border-[#0071E3]"
        />
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {FILTERS.map((filter) => {
          const isActive = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              onClick={() => onFilterChange(filter.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer shrink-0 ${
                isActive
                  ? "bg-[#1D1D1F] text-white"
                  : "bg-white text-[#6E6E73] border border-[#E5E5EA] hover:text-[#1D1D1F]"
              }`}
            >
              <span>{filter.label}</span>
              <span
                className={`text-xs ${
                  isActive ? "text-white/75" : "text-[#6E6E73]/75"
                }`}
              >
                {counts[filter.id]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
