import { useState } from "react";
import { LinkItem } from "../types";

interface LinkCardProps {
  link: LinkItem;
  viewMode?: "grid" | "list";
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default function LinkCard({
  link,
  viewMode = "grid",
  onToggleFavorite,
  onDelete,
}: LinkCardProps) {
  const [copied, setCopied] = useState(false);
  const domain = getDomain(link.url);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (viewMode === "list") {
    return (
      <div className="group bg-white rounded-xl border border-[#E5E5EA] px-4 py-3 hover:shadow-[0_4px_16px_rgba(0,0,0,0.04)] transition-all flex items-center justify-between gap-4">
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 min-w-0 flex-1"
        >
          <img
            src={`https://www.google.com/s2/favicons?domain=${domain}&sz=32`}
            alt=""
            className="w-8 h-8 rounded-lg bg-[#F5F5F7] border border-[#E5E5EA] p-1 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {link.isUnread && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#0071E3] shrink-0" />
              )}
              <h3 className="text-sm font-semibold text-[#1D1D1F] truncate group-hover:text-[#0071E3] transition-colors">
                {link.title}
              </h3>
            </div>
            <p className="text-xs text-[#6E6E73] truncate">{domain}</p>
          </div>
        </a>

        <div className="flex items-center gap-2 shrink-0">
          {link.tag && (
            <span className="hidden sm:inline-block px-2.5 py-0.5 text-xs font-medium bg-[#F5F5F7] text-[#6E6E73] rounded-full">
              {link.tag}
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1 text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7] rounded-md transition-colors cursor-pointer"
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(link.id)}
            aria-label="Toggle favorite"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              link.isFavorite
                ? "text-amber-500 bg-amber-50"
                : "text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]"
            }`}
          >
            <svg className="w-4 h-4" fill={link.isFavorite ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => onDelete(link.id)}
            className="px-2 py-1 text-xs font-medium text-[#6E6E73] hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group bg-white rounded-2xl border border-[#E5E5EA] p-5 hover:shadow-[0_10px_30px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start gap-3.5 min-w-0 flex-1"
        >
          <img
            src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`}
            alt=""
            className="w-10 h-10 rounded-xl bg-[#F5F5F7] border border-[#E5E5EA] p-1.5 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {link.isUnread && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#0071E3] shrink-0" />
              )}
              <h3 className="text-[15px] font-semibold text-[#1D1D1F] leading-snug line-clamp-2 group-hover:text-[#0071E3] transition-colors">
                {link.title}
              </h3>
            </div>
            <p className="text-xs text-[#6E6E73] truncate mt-1">{domain}</p>
          </div>
        </a>

        <button
          type="button"
          onClick={() => onToggleFavorite(link.id)}
          aria-label="Toggle favorite"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
            link.isFavorite
              ? "text-amber-500 bg-amber-50"
              : "text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]"
          }`}
        >
          <svg
            className="w-4 h-4"
            fill={link.isFavorite ? "currentColor" : "none"}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
            />
          </svg>
        </button>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[#F5F5F7]">
        <div>
          {link.tag && (
            <span className="inline-block px-2.5 py-0.5 text-xs font-medium bg-[#F5F5F7] text-[#6E6E73] rounded-full">
              {link.tag}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1 text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7] rounded-md transition-colors cursor-pointer"
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={() => onDelete(link.id)}
            className="px-2.5 py-1 text-xs font-medium text-[#6E6E73] hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
