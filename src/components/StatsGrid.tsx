import { BookOpen, Bookmark, Star } from 'lucide-react';

interface StatsGridProps {
  total: number;
  favorites: number;
  unread: number;
}

export function StatsGrid({ total, favorites, unread }: StatsGridProps) {
  const cards = [
    {
      label: 'Total Saved',
      value: total,
      icon: BookOpen,
      iconStyle: {
        color: 'var(--accent)',
        background: 'color-mix(in srgb, var(--accent) 10%, var(--bg-surface))',
      },
    },
    {
      label: 'Favorites',
      value: favorites,
      icon: Star,
      iconStyle: {
        color: '#d28a00',
        background: 'rgba(245, 158, 11, 0.12)',
      },
    },
    {
      label: 'Unread',
      value: unread,
      icon: Bookmark,
      iconStyle: {
        color: '#7655d8',
        background: 'rgba(118, 85, 216, 0.11)',
      },
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-2 md:gap-[0.9rem]">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            style={{ boxShadow: 'var(--shadow-card)' }}
            className="relative min-h-[108px] overflow-hidden rounded-[15px] border border-border bg-surface p-2.5 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-hover)] sm:p-3 md:min-h-[120px] md:px-[1.1rem] md:py-4"
          >
            <span className="flex items-center gap-2 text-[0.7rem] font-medium text-secondary sm:gap-[0.6rem] sm:text-[0.8rem]">
              <span
                aria-hidden="true"
                style={card.iconStyle}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-[10px] sm:h-8 sm:w-8"
              >
                <Icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
              </span>
              {card.label}
            </span>
            <strong className="mt-2 block text-[1.3rem] leading-none font-semibold tracking-[-0.045em] min-[441px]:text-[1.6rem] md:text-[1.85rem]">
              {card.value}
            </strong>
          </div>
        );
      })}
    </div>
  );
}
