interface EqualizerBarsProps {
  active: boolean;
  size?: 'sm' | 'md';
}

export function EqualizerBars({ active, size = 'md' }: EqualizerBarsProps) {
  const heightClass = size === 'sm' ? 'h-3.5' : 'h-5';
  const widthClass = size === 'sm' ? 'w-[3px]' : 'w-1';

  return (
    <span
      className={`inline-flex items-end gap-[3px] ${heightClass}`}
      aria-hidden="true"
    >
      <span
        className={`${widthClass} h-full rounded-full bg-[var(--accent-gold)] eq-bar ${
          active ? 'eq-bar-1' : 'scale-y-30 opacity-45'
        }`}
      />
      <span
        className={`${widthClass} h-full rounded-full bg-[var(--accent-gold)] eq-bar ${
          active ? 'eq-bar-2' : 'scale-y-50 opacity-45'
        }`}
      />
      <span
        className={`${widthClass} h-full rounded-full bg-[var(--accent-gold)] eq-bar ${
          active ? 'eq-bar-3' : 'scale-y-25 opacity-45'
        }`}
      />
      <span
        className={`${widthClass} h-full rounded-full bg-[var(--accent-gold)] eq-bar ${
          active ? 'eq-bar-4' : 'scale-y-40 opacity-45'
        }`}
      />
    </span>
  );
}
