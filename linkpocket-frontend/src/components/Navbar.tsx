import { useNavigate } from "react-router-dom";

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onAddClick: () => void;
}

export default function Navbar({
  searchQuery,
  onSearchChange,
  onAddClick,
}: NavbarProps) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E5E5EA]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#F5F5F7] border border-[#E5E5EA] flex items-center justify-center">
            <svg
              className="w-4 h-4 text-[#1D1D1F]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
              />
            </svg>
          </div>
          <span className="text-base font-semibold tracking-tight text-[#1D1D1F]">
            LinkPocket
          </span>
        </div>

        {/* Center: Search */}
        <div className="hidden sm:flex flex-1 max-w-md relative">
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
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search saved links..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15 rounded-[10px] text-[#1D1D1F] placeholder-[#6E6E73] focus:outline-none transition"
          />
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onAddClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0071E3] hover:bg-[#0077ED] text-white text-sm font-medium rounded-[10px] transition-colors cursor-pointer"
          >
            <span className="text-base leading-none">+</span>
            <span>Add Link</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="px-3 py-2 text-sm font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7] rounded-[10px] transition-colors cursor-pointer"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
