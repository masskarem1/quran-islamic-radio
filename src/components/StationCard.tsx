import { memo } from 'react';
import {
  ExternalLink,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Star,
  Trash2,
} from 'lucide-react';
import type { Language, PlaybackStatus, Station } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { formatRepeatBadge, isNonLiveCard, type RepeatTarget } from '../utils/playbackProgress';
import { EqualizerBars } from './EqualizerBars';
import { StationLogo } from './StationLogo';

interface StationCardProps {
  t: TranslationDictionary;
  language: Language;
  station: Station;
  isSelected: boolean;
  status: PlaybackStatus;
  isFavorite: boolean;
  isReportedBroken?: boolean;
  repeatTarget?: RepeatTarget;
  repeatPlayNumber?: number;
  isActiveSeekable?: boolean;
  onSelect: (station: Station) => void;
  onToggleFavorite: (stationId: string) => void;
  onToggleRepeat?: (station: Station) => void;
  onDeleteCustom?: (stationId: string) => void;
}

export const StationCard = memo(function StationCard({
  t,
  language,
  station,
  isSelected,
  status,
  isFavorite,
  isReportedBroken = false,
  repeatTarget = null,
  repeatPlayNumber = 1,
  isActiveSeekable = false,
  onSelect,
  onToggleFavorite,
  onToggleRepeat,
  onDeleteCustom,
}: StationCardProps) {
  const isPortalOnly = station.streamType === 'maspero-portal';
  const showRepeatOption =
    Boolean(onToggleRepeat) &&
    (isNonLiveCard(station) || (isSelected && isActiveSeekable));
  const isCardRepeating = Boolean(isSelected && repeatTarget !== null);
  const repeatBadge = isSelected
    ? formatRepeatBadge(repeatTarget, repeatPlayNumber)
    : null;
  const isActivePlaying =
    !isPortalOnly && isSelected && (status === 'playing' || status === 'ad');
  const isActiveLoading = !isPortalOnly && isSelected && status === 'loading';

  const primaryName = language === 'ar' ? station.nameAr : station.nameEn;

  return (
    <article
      onClick={() => onSelect(station)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(station);
        }
      }}
      className={`group relative rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 sm:gap-3 transition-all duration-200 cursor-pointer select-none ${
        isSelected
          ? 'bg-gradient-to-br from-[var(--accent-gold-soft)]/50 via-[var(--bg-surface)] to-[var(--bg-surface)] border-[var(--accent-gold)] ring-1 ring-[var(--accent-gold)]/45 shadow-[var(--shadow-card-hover)]'
          : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/40 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5'
      }`}
    >
      {/* Top Row: Logo + Full Unobstructed Title */}
      <div className="flex items-center gap-3">
        <StationLogo
          station={station}
          language={language}
          sizeClass="w-11 h-11 sm:w-12 sm:h-12"
          isLive={isActivePlaying}
        />

        <div className="flex-1 min-w-0">
          <h3 className="text-[15px] sm:text-base font-bold text-[var(--text-primary)] leading-snug break-words">
            {primaryName}
          </h3>
        </div>
      </div>

      {/* Bottom Row: Clean Metadata & Favorite/Delete */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]/80">
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]">
            {t.categories[station.category]}
          </span>
          <span className="hidden sm:inline-flex text-[10px] font-mono-tech px-1.5 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            {t.streamTypes[station.streamType]}
          </span>
          {station.country && (
            <span className="hidden sm:inline-flex text-[10px] font-mono-tech px-1.5 py-0.5 rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]">
              {station.country}
            </span>
          )}
          {station.bitrate && (
            <span
              className={`items-center gap-1 whitespace-nowrap text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                station.bitrate <= 64
                  ? 'inline-flex bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                  : 'hidden sm:inline-flex bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]'
              }`}
            >
              <span dir="ltr" className="font-mono-tech">
                {station.bitrate}k
              </span>
              {station.bitrate <= 64 && (
                <>
                  <span aria-hidden="true" className="opacity-45">
                    ·
                  </span>
                  <span>{t.pulse.dataSaverBadge}</span>
                </>
              )}
            </span>
          )}
          {isReportedBroken && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/25">
              {t.pulse.reportedOfflineBadge}
            </span>
          )}
          {isActivePlaying && (
            <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded-full bg-[var(--accent-gold-soft)]">
              <EqualizerBars active size="sm" />
              <span className="text-[10px] font-extrabold text-[var(--accent-gold)] uppercase tracking-wider">
                {t.onAir}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {showRepeatOption && onToggleRepeat && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleRepeat(station);
              }}
              aria-pressed={isCardRepeating}
              aria-label={
                repeatBadge
                  ? `${t.seek.repeatOn} (${repeatBadge})`
                  : t.seek.repeatOff
              }
              title={
                repeatBadge
                  ? `${t.seek.repeatOn} (${repeatBadge})`
                  : t.seek.repeatOff
              }
              className={`inline-flex items-center gap-1 p-1.5 rounded-lg transition-colors cursor-pointer ${
                isCardRepeating
                  ? 'text-[var(--accent-gold)] bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/40'
                  : 'text-[var(--text-muted)] hover:text-[var(--accent-gold)] hover:bg-[var(--bg-surface-elevated)]'
              }`}
            >
              {isCardRepeating ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
              {repeatBadge && (
                <bdi
                  dir="ltr"
                  className="text-[10px] font-mono-tech font-extrabold tabular-nums"
                >
                  {repeatBadge}
                </bdi>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(station.id);
            }}
            aria-label={isFavorite ? t.favoriteRemove : t.favoriteAdd}
            title={isFavorite ? t.favoriteRemove : t.favoriteAdd}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isFavorite
                ? 'text-[var(--accent-gold)] bg-[var(--accent-gold-soft)]'
                : 'text-[var(--text-muted)] hover:text-[var(--accent-gold)] hover:bg-[var(--bg-surface-elevated)]'
            }`}
          >
            <Star className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          {station.isCustom && onDeleteCustom && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteCustom(station.id);
              }}
              aria-label={t.deleteCustom}
              title={t.deleteCustom}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
              isActivePlaying || isActiveLoading
                ? 'bg-[var(--accent-gold)] text-[#0b101b]'
                : 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] group-hover:bg-[var(--accent-gold)] group-hover:text-[#0b101b]'
            }`}
          >
            {isPortalOnly ? (
              <ExternalLink className="w-4 h-4" />
            ) : isActiveLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isActivePlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </span>
        </div>
      </div>
    </article>
  );
});
