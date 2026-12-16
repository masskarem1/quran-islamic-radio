import { useMemo, useState, type FormEvent } from 'react';
import { Radio, X } from 'lucide-react';
import type { Station, StationCategory } from '../types/radio';
import type { TranslationDictionary } from '../i18n/translations';
import { parseStreamInput } from '../utils/streamParser';

interface AddStationModalProps {
  t: TranslationDictionary;
  isOpen: boolean;
  onClose: () => void;
  onSaveAndPlay: (station: Station) => void;
}

const CUSTOM_CATEGORIES: StationCategory[] = [
  'custom',
  'quran',
  'tafsir',
  'adhkar',
  'islamic',
  'translations',
];

export function AddStationModal({
  t,
  isOpen,
  onClose,
  onSaveAndPlay,
}: AddStationModalProps) {
  const [name, setName] = useState('');
  const [rawUrl, setRawUrl] = useState('');
  const [category, setCategory] = useState<StationCategory>('custom');
  const [logoUrl, setLogoUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const detected = useMemo(() => parseStreamInput(rawUrl), [rawUrl]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg(t.errors.nameRequired);
      return;
    }

    const parsed = parseStreamInput(rawUrl);
    if (!parsed.valid || !parsed.streamType) {
      setErrorMsg(t.errors[parsed.errorKey ?? 'invalidUrl']);
      return;
    }

    const newStation: Station = {
      id: `custom-${Date.now()}`,
      nameAr: trimmedName,
      nameEn: trimmedName,
      descriptionAr: parsed.streamUrl ?? `Dailymotion (${parsed.dailymotionId})`,
      descriptionEn: parsed.streamUrl ?? `Dailymotion (${parsed.dailymotionId})`,
      category,
      streamType: parsed.streamType,
      dailymotionId: parsed.dailymotionId,
      streamUrl: parsed.streamUrl,
      logoUrl: logoUrl.trim() || undefined,
      isCustom: true,
    };

    setName('');
    setRawUrl('');
    setCategory('custom');
    setLogoUrl('');
    setErrorMsg(null);
    onSaveAndPlay(newStation);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-station-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-6"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="add-station-title"
                className="text-lg font-extrabold text-[var(--text-primary)]"
              >
                {t.modalAddTitle}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {t.modalAddSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="custom-station-name"
              className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5"
            >
              {t.fieldStationName}
            </label>
            <input
              id="custom-station-name"
              name="stationName"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={t.fieldStationNamePlaceholder}
              className="w-full rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="custom-stream-url"
                className="block text-xs font-bold text-[var(--text-secondary)]"
              >
                {t.fieldStreamUrl}
              </label>
              {detected.valid && detected.streamType && (
                <span className="text-[11px] font-mono-tech px-2 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                  {t.detectedFormat}: {t.streamTypes[detected.streamType]}
                </span>
              )}
            </div>
            <input
              id="custom-stream-url"
              name="streamUrl"
              type="url"
              dir="ltr"
              value={rawUrl}
              onChange={(e) => {
                setRawUrl(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={t.fieldStreamUrlPlaceholder}
              className="w-full rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none px-3.5 py-2.5 text-sm font-mono-tech text-[var(--text-primary)] text-start"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="custom-station-category"
                className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5"
              >
                {t.fieldCategory}
              </label>
              <select
                id="custom-station-category"
                name="stationCategory"
                value={category}
                onChange={(e) => setCategory(e.target.value as StationCategory)}
                className="w-full rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none px-3 py-2.5 text-sm text-[var(--text-primary)]"
              >
                {CUSTOM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.categories[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-station-logo"
                className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5"
              >
                {t.fieldLogoUrl}
              </label>
              <input
                id="custom-station-logo"
                name="logoUrl"
                type="url"
                dir="ltr"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder={t.fieldLogoUrlPlaceholder}
                className="w-full rounded-xl bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-gold)] focus:outline-none px-3 py-2.5 text-sm font-mono-tech text-[var(--text-primary)] text-start"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-sm font-bold text-[var(--text-secondary)] cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[#0b101b] text-sm font-extrabold cursor-pointer"
            >
              {t.saveAndPlay}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
