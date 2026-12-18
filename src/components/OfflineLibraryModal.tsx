import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  Loader2,
  Pause,
  Play,
  Search,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';
import type { Language, PlaybackStatus, Station } from '../types/radio';
import {
  formatByteSize,
  type OfflineAudioMeta,
} from '../utils/offlineAudioStore';

interface OfflineLibraryModalProps {
  t: TranslationDictionary;
  language: Language;
  isOpen: boolean;
  isOnline: boolean;
  savedTracks: OfflineAudioMeta[];
  totalSizeBytes: number;
  activeStationId: string;
  status: PlaybackStatus;
  onPlayTrack: (station: Station) => void;
  onRemoveTrack: (stationId: string) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function OfflineLibraryModal({
  t,
  language,
  isOpen,
  isOnline,
  savedTracks,
  totalSizeBytes,
  activeStationId,
  status,
  onPlayTrack,
  onRemoveTrack,
  onClearAll,
  onClose,
}: OfflineLibraryModalProps) {
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return savedTracks;
    return savedTracks.filter((item) => {
      const hay = `${item.station.nameAr} ${item.station.nameEn} ${item.station.descriptionAr} ${item.station.descriptionEn}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, savedTracks]);

  if (!isOpen) return null;

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="offline-library-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
              <HardDrive className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="offline-library-title"
                className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] truncate"
              >
                {t.offline.modalTitle}
              </h2>
              <p className="text-xs text-[var(--text-muted)] leading-snug">
                {t.offline.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.dismiss}
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/50 space-y-2">
          {!isOnline && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-300">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{t.offline.offlineBanner}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
                  isOnline
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                }`}
              >
                {isOnline ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5" />
                )}
                <span>
                  {isOnline ? t.offline.onlineStatus : t.offline.offlineStatus}
                </span>
              </span>

              <span className="px-2.5 py-1 rounded-full bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                {t.offline.savedCount(savedTracks.length)}
              </span>

              <span
                dir="ltr"
                className="px-2.5 py-1 rounded-full bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/30 text-[var(--accent-gold)] font-mono-tech"
              >
                {t.offline.storageUsed(formatByteSize(totalSizeBytes))}
              </span>
            </div>

            {savedTracks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (!confirmClear) {
                    setConfirmClear(true);
                    return;
                  }
                  setConfirmClear(false);
                  onClearAll();
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  confirmClear
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                }`}
              >
                <Trash2 className="w-3 h-3" />
                <span>
                  {confirmClear ? t.offline.confirmClearAll : t.offline.clearAll}
                </span>
              </button>
            )}
          </div>

          {savedTracks.length >= 5 && (
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.offline.searchPlaceholder}
                className="w-full ps-9 pe-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
            </div>
          )}
        </div>

        {/* Saved Items List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5">
          {filteredTracks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface-elevated)]/40 py-12 px-6 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <Download className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                {t.offline.emptyTitle}
              </h3>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
                {t.offline.emptySubtitle}
              </p>
            </div>
          ) : (
            filteredTracks.map((item) => {
              const st = item.station;
              const isSelected = st.id === activeStationId;
              const isPlaying =
                isSelected && (status === 'playing' || status === 'ad');
              const isLoading = isSelected && status === 'loading';
              const title = language === 'ar' ? st.nameAr : st.nameEn;
              const subtitle =
                language === 'ar' ? st.descriptionAr : st.descriptionEn;

              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                    isSelected
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)]/35'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onPlayTrack(st)}
                    aria-label={`${isPlaying ? t.pause : t.play} ${title}`}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      isPlaying || isLoading
                        ? 'bg-[var(--accent-gold)] text-[#090d16]'
                        : 'bg-[var(--bg-surface)] hover:bg-[var(--accent-gold)] text-[var(--text-primary)] hover:text-[#090d16] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" />
                    )}
                  </button>

                  <div
                    onClick={() => onPlayTrack(st)}
                    className="min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {title}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)] mt-0.5">
                      <span className="truncate max-w-[220px]">{subtitle}</span>
                      <span aria-hidden="true" className="opacity-45">
                        •
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono-tech font-bold text-emerald-400"
                      >
                        {formatByteSize(item.sizeBytes)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveTrack(item.id)}
                    aria-label={`${t.offline.removeOffline} ${title}`}
                    title={t.offline.removeOffline}
                    className="p-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
