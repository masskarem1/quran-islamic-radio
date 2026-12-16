import { History } from 'lucide-react';
import type { Language, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { StationLogo } from './StationLogo';

interface RecentlyPlayedStripProps {
  t: TranslationDictionary;
  language: Language;
  stations: Station[];
  activeStationId: string;
  onSelectStation: (station: Station) => void;
}

export function RecentlyPlayedStrip({
  t,
  language,
  stations,
  activeStationId,
  onSelectStation,
}: RecentlyPlayedStripProps) {
  if (stations.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wide">
        <History className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
        <span>{t.recentlyPlayed}</span>
      </div>
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
        {stations.map((station) => {
          const isActive = station.id === activeStationId;
          const label = language === 'ar' ? station.nameAr : station.nameEn;

          return (
            <button
              key={station.id}
              type="button"
              onClick={() => onSelectStation(station)}
              className={`shrink-0 inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)] text-[var(--accent-gold)]'
                  : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <StationLogo
                station={station}
                language={language}
                sizeClass="w-6 h-6"
              />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
