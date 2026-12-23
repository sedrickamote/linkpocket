import type { LinkItem } from '../types/link';

export const INITIAL_LINKS: LinkItem[] = [
  {
    id: '1',
    title: 'Apple Human Interface Guidelines',
    url: 'https://developer.apple.com/design/human-interface-guidelines/',
    tag: 'Design',
    isFavorite: true,
    isUnread: false,
  },
  {
    id: '2',
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/',
    tag: 'Docs',
    isFavorite: false,
    isUnread: true,
  },
  {
    id: '3',
    title: 'CSS-Tricks',
    url: 'https://css-tricks.com/',
    tag: 'Reading',
    isFavorite: true,
    isUnread: true,
  },
];

export function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function normalizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}
