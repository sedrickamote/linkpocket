import { Copy, Pencil, Star, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getDomain } from '../data/initialLinks';
import type { LinkItem } from '../types/link';

interface LinkCardProps {
  link: LinkItem;
  onToggleFavorite: (id: string) => void;
  onEdit: (link: LinkItem) => void;
  onDelete: (link: LinkItem) => void;
}

export function LinkCard({ link, onToggleFavorite, onEdit, onDelete }: LinkCardProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const domain = getDomain(link.url);
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
  const description = link.description?.trim();

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(link.url);
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <article className="link-card relative z-0 flex flex-col justify-between gap-3.5 overflow-visible rounded-[14px] border border-border bg-surface p-[1.15rem] transition-all duration-150 hover:z-10 hover:-translate-y-0.5 hover:shadow-[var(--shadow-hover)] focus-within:z-10 focus-within:-translate-y-0.5 focus-within:shadow-[var(--shadow-hover)]">
      <div className="flex items-start justify-between gap-3">
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-w-0 flex-1 items-start gap-3 rounded-[8px] text-inherit no-underline"
        >
          <img
            src={faviconUrl}
            alt=""
            className="h-9 w-9 shrink-0 rounded-[10px] border border-border bg-subtle p-[5px]"
          />
          <div className="min-w-0">
            <div className="text-[0.9375rem] leading-[1.35] font-semibold tracking-[-0.015em]">
              {link.title}
            </div>
            <div className="mt-[0.15rem] text-xs text-secondary">{domain}</div>
          </div>
        </a>

        <button
          type="button"
          onClick={() => onToggleFavorite(link.id)}
          aria-label="Toggle favorite"
          style={{ color: link.isFavorite ? '#f59e0b' : 'var(--text-secondary)' }}
          className="inline-flex min-h-[30px] cursor-pointer items-center justify-center rounded-[7px] px-2 py-1 text-xs font-medium transition-all hover:bg-subtle active:scale-[0.97]"
        >
          <Star
            className="h-[15px] w-[15px]"
            strokeWidth={1.8}
            fill={link.isFavorite ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      <div className="flex items-center justify-between border-t border-subtle pt-[0.65rem]">
        <div>
          {link.tag && (
            <span className="rounded-full bg-subtle px-[0.6rem] py-[0.2rem] text-[0.7rem] font-medium text-secondary">
              {link.tag}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-[0.35rem]">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[30px] cursor-pointer items-center justify-center gap-[0.32rem] rounded-[7px] px-2 py-1 text-xs font-medium text-secondary transition-all hover:bg-subtle hover:text-primary active:scale-[0.97]"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span>{copied ? 'Copied' : 'Copy link'}</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(link)}
            className="inline-flex min-h-[30px] cursor-pointer items-center justify-center gap-[0.32rem] rounded-[7px] px-2 py-1 text-xs font-medium text-secondary transition-all hover:bg-subtle hover:text-primary active:scale-[0.97]"
          >
            <Pencil className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(link)}
            className="inline-flex min-h-[30px] cursor-pointer items-center justify-center gap-[0.32rem] rounded-[7px] px-2 py-1 text-xs font-medium text-secondary transition-all hover:bg-[#dc2626]/10 hover:text-[#d92d20] active:scale-[0.97]"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Hover / Focus-Within Preview Popover (Static on touch devices) */}
      <section
        aria-label="Complete link information"
        style={{
          borderColor: 'color-mix(in srgb, var(--accent) 18%, var(--border))',
          boxShadow: '0 18px 44px rgba(25, 25, 35, 0.2)',
        }}
        className="link-preview overflow-auto rounded-[16px] border bg-surface p-4 text-primary"
      >
        <div className="flex items-center gap-3">
          <img
            src={faviconUrl}
            alt=""
            className="h-[42px] w-[42px] shrink-0 rounded-[11px] border border-border bg-subtle object-contain p-1.5"
          />
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-[0.98rem] leading-[1.35] font-semibold tracking-[-0.02em]">
              {link.title}
            </h2>
            <p className="mt-[0.15rem] text-[0.78rem] text-secondary">{domain}</p>
          </div>
          <span
            aria-label={link.isFavorite ? 'Favorite' : 'Not a favorite'}
            className="text-[1.2rem] text-[#f59e0b]"
          >
            <Star
              className="h-[19px] w-[19px]"
              strokeWidth={1.8}
              fill={link.isFavorite ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </span>
        </div>

        <div className="mt-[0.85rem] flex flex-wrap items-center gap-[0.4rem]">
          {link.tag && (
            <span className="rounded-[7px] bg-subtle px-2 py-1 text-[0.7rem] font-medium text-secondary">
              {link.tag}
            </span>
          )}
          <span
            className={`rounded-full px-2 py-1 text-[0.7rem] font-medium ${
              link.isUnread
                ? 'bg-[rgba(245,158,11,0.12)] text-[#b76e00]'
                : 'bg-[rgba(34,197,94,0.11)] text-[#16834a]'
            }`}
          >
            {link.isUnread ? 'Unread' : 'Read'}
          </span>
        </div>

        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-[0.85rem] block break-all rounded-[9px] bg-subtle px-3 py-[0.65rem] text-[0.78rem] leading-[1.45] text-accent no-underline hover:underline"
        >
          {link.url}
        </a>

        <div className="mt-[0.8rem] border-t border-border pt-[0.7rem]">
          <strong className="mb-[0.35rem] block text-[0.76rem]">Description</strong>
          <p className="break-words whitespace-pre-wrap text-[0.8rem] leading-[1.55] text-secondary">
            {description || 'No description added.'}
          </p>
        </div>

        <div className="mt-[0.8rem] flex flex-wrap items-center justify-start gap-[0.35rem] border-t border-border pt-[0.65rem]">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-8 cursor-pointer items-center justify-center gap-[0.32rem] rounded-[7px] px-2 py-1 text-xs font-medium text-secondary transition-all hover:bg-subtle hover:text-primary active:scale-[0.97]"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span>{copied ? 'Copied' : 'Copy link'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(link.id)}
            className="inline-flex min-h-8 cursor-pointer items-center justify-center rounded-[7px] px-2 py-1 text-xs font-medium text-secondary transition-all hover:bg-subtle hover:text-primary active:scale-[0.97]"
          >
            {link.isFavorite ? 'Remove favorite' : 'Add to favorites'}
          </button>

          <button
            type="button"
            onClick={() => onEdit(link)}
            className="inline-flex min-h-8 cursor-pointer items-center justify-center rounded-[7px] px-2 py-1 text-xs font-medium text-secondary transition-all hover:bg-subtle hover:text-primary active:scale-[0.97]"
          >
            Edit
          </button>

          <button
            type="button"
            onClick={() => onDelete(link)}
            className="inline-flex min-h-8 cursor-pointer items-center justify-center rounded-[7px] px-2 py-1 text-xs font-medium text-secondary transition-all hover:bg-[#dc2626]/10 hover:text-[#d92d20] active:scale-[0.97]"
          >
            Delete
          </button>

          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center justify-center rounded-[7px] px-[0.55rem] py-[0.3rem] text-[0.76rem] font-semibold text-accent no-underline hover:bg-subtle"
          >
            Open link
          </a>
        </div>
      </section>
    </article>
  );
}
