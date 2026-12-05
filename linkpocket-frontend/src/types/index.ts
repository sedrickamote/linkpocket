export type LinkFilter = "all" | "favorites" | "unread";

export interface LinkItem {
  id: string;
  title: string;
  url: string;
  tag?: string;
  isFavorite: boolean;
  isUnread: boolean;
  createdAt: string;
}
