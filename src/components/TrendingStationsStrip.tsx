import { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import type { Language, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import type { TrendingEntry } from '../hooks/useStationPulse';
import { StationLogo } from './StationLogo';

interface TrendingStationsStripProps {
  t: TranslationDictionary;
  language: Language;
  stations: Station[];
  trendingToday: TrendingEntry[];
  trendingAllTime: TrendingEntry[];
  activeStationId: string;
  onSelectStation: (station: Station) => void;
}

export function TrendingStationsStrip({
  t,
  language,
  stations,
  trendingToday,
  trendingAllTime,
  activeStationId,
  onSelectStation,
}: TrendingStationsStripProps) {
  const [tab, setTab] = useState<'today' | 'all'>('today');

  const stationById = useMemo(() => {
    const map = new Map<string, Station>();
    for (const s of stations) {
      map.set(s.id, s);
    }
    return map;
  }, [stations]);

  const resolvedToday = useMemo(
    () =>
      trendingToday
        .map((entry) => ({ entry, station: stationById.get(entry.stationId) }))
        .filter(
          (item): item is { entry: TrendingEntry; station: Station } =>
            Boolean(item.station)
        ),
    [stationById, trendingToday]
  );

  const resolvedAllTime = useMemo(
    () =>
      trendingAllTime
        .map((entry) => ({ entry, station: stationById.get(entry.stationId) }))
        .filter(
          (item): item is { entry: TrendingEntry; station: Station } =>
            Boolean(item.station)
        ),
    [stationById, trendingAllTime]
  );

  const activeItems =
    tab === 'today'
      ? resolvedToday.length > 0
        ? resolvedToday
        : resolvedAllTime
      : resolvedAllTime.length > 0
      ? resolvedAllTime
      : resolvedToday;

  if (activeItems.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wide">
          <Flame className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
          <span>{t.pulse.trendingHeading}</span>
        </div>

        <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setTab('today')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
              tab === 'today'
                ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.pulse.trendingToday}
          </button>
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
              tab === 'all'
                ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.pulse.trendingAllTime}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
        {activeItems.map(({ entry, station }, index) => {
          const isActive = station.id === activeStationId;
          const label = language === 'ar' ? station.nameAr : station.nameEn;

          return (
            <button
              key={`${tab}-${station.id}`}
              type="button"
              onClick={() => onSelectStation(station)}
              className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--accent-gold-soft)] border-[var(--accent-gold)] text-[var(--accent-gold)]'
                  : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="text-[10px] font-mono-tech font-extrabold text-[var(--accent-gold)]">
                #{index + 1}
              </span>
              <StationLogo
                station={station}
                language={language}
                sizeClass="w-5 h-5"
              />
              <span className="whitespace-nowrap">{label}</span>
              <span className="text-[10px] font-mono-tech px-1.5 py-0.5 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]">
                {t.pulse.playsCount(entry.plays)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
