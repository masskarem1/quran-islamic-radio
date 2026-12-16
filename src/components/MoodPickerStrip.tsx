import { Shuffle, X } from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';
import type { SmartMoodId } from '../utils/arabicNormalize';

interface MoodPickerStripProps {
  t: TranslationDictionary;
  selectedMood: SmartMoodId | null;
  onSelectMood: (mood: SmartMoodId | null) => void;
  onSurpriseMe: () => void;
}

const ORDERED_MOODS: SmartMoodId[] = [
  'calm',
  'egyptian',
  'haramain',
  'memorization',
  'mujawwad',
  'tafsir',
];

export function MoodPickerStrip({
  t,
  selectedMood,
  onSelectMood,
  onSurpriseMe,
}: MoodPickerStripProps) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
      <button
        type="button"
        onClick={onSurpriseMe}
        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-gold-soft)] hover:bg-[var(--accent-gold)]/25 border border-[var(--accent-gold)]/40 text-xs font-extrabold text-[var(--accent-gold)] transition-colors cursor-pointer"
      >
        <Shuffle className="w-3.5 h-3.5" />
        <span>{t.smart.surpriseMe}</span>
      </button>

      {ORDERED_MOODS.map((mood) => {
        const isActive = selectedMood === mood;
        return (
          <button
            key={mood}
            type="button"
            onClick={() => onSelectMood(isActive ? null : mood)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              isActive
                ? 'bg-[var(--accent-gold)] border-[var(--accent-gold)] text-[#0b101b]'
                : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{t.smart.moods[mood]}</span>
          </button>
        );
      })}

      {selectedMood && (
        <button
          type="button"
          onClick={() => onSelectMood(null)}
          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface-elevated)] hover:bg-[var(--bg-surface-hover)] text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
        >
          <X className="w-3 h-3" />
          <span>{t.smart.clearMood}</span>
        </button>
      )}
    </div>
  );
}
