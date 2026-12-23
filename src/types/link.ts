export interface LinkItem {
  id: string;
  title: string;
  url: string;
  tag?: string;
  description?: string;
  isFavorite: boolean;
  isUnread: boolean;
}

export type FilterType = 'all' | 'favorites' | 'unread';

export type ViewMode = 'grid' | 'list';

export type ToastVariant = 'success' | 'danger';

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  variant: ToastVariant;
}

export interface LinkFormValues {
  url: string;
  title: string;
  tag: string;
  description: string;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  acceptLabel: string;
}
