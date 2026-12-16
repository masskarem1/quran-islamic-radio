import { Star } from 'lucide-react';
import type { FilterCategory } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';

interface CategoryFilterBarProps {
  t: TranslationDictionary;
  selectedCategory: FilterCategory;
  categoryCounts: Partial<Record<FilterCategory, number>>;
  onSelectCategory: (category: FilterCategory) => void;
}

const ORDERED_CATEGORIES: FilterCategory[] = [
  'all',
  'favorites',
  'quran',
  'tafsir',
  'adhkar',
  'islamic',
  'translations',
  'custom',
];

export function CategoryFilterBar({
  t,
  selectedCategory,
  categoryCounts,
  onSelectCategory,
}: CategoryFilterBarProps) {
  return (
    <div
      role="tablist"
      aria-label={t.allStationsHeading}
      className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
    >
      {ORDERED_CATEGORIES.map((category) => {
        const isActive = selectedCategory === category;
        const countBadge =
          category === 'all' ? null : (categoryCounts[category] ?? 0);

        return (
          <button
            key={category}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onSelectCategory(category)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
              isActive
                ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-[#0b101b]'
                : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {category === 'favorites' && (
              <Star
                className={`w-3.5 h-3.5 ${
                  isActive ? 'fill-current' : 'text-[var(--accent-gold)]'
                }`}
              />
            )}
            <span>{t.categories[category]}</span>
            {countBadge !== null && (
              <span
                className={`text-[11px] font-mono-tech px-1.5 py-0.2 rounded-full ${
                  isActive
                    ? 'bg-[#0b101b]/15 text-[#0b101b]'
                    : 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {countBadge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
