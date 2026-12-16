import { Keyboard, X } from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';

interface ShortcutsModalProps {
  t: TranslationDictionary;
  isOpen: boolean;
  onClose: () => void;
}

export function ShortcutsModal({ t, isOpen, onClose }: ShortcutsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-6"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center">
              <Keyboard className="w-5 h-5" />
            </div>
            <h2
              id="shortcuts-title"
              className="text-lg font-extrabold text-[var(--text-primary)]"
            >
              {t.shortcutsTitle}
            </h2>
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

        <ul className="divide-y divide-[var(--border-subtle)]">
          {t.shortcutsList.map((item) => (
            <li
              key={item.label}
              className="py-2.5 flex items-center justify-between gap-3"
            >
              <span className="text-sm text-[var(--text-secondary)]">
                {item.label}
              </span>
              <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
                {item.keys.map((keyLabel) => (
                  <kbd
                    key={keyLabel}
                    className="font-mono-tech text-xs font-semibold px-2 py-1 rounded-lg bg-[var(--bg-surface-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)]"
                  >
                    {keyLabel}
                  </kbd>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
