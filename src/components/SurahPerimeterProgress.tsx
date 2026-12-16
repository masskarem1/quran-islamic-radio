interface SurahPerimeterProgressProps {
  percent: number;
  isCompleted: boolean;
  radiusPx?: number;
}

/**
 * 4-sided animated SVG rounded-rectangle perimeter progress ring wrapping
 * all four edges of a Surah card cleanly in both RTL and LTR layouts.
 */
export function SurahPerimeterProgress({
  percent,
  isCompleted,
  radiusPx = 16,
}: SurahPerimeterProgressProps) {
  if (percent <= 0 && !isCompleted) {
    return null;
  }

  const effectivePct = isCompleted
    ? 100
    : Math.max(2, Math.min(99.5, Number.isFinite(percent) ? percent : 0));
  const strokeDashoffset = Number((100 - effectivePct).toFixed(2));

  return (
    <svg
      aria-hidden="true"
      data-perimeter-pct={Math.round(effectivePct)}
      className="pointer-events-none absolute inset-0 w-full h-full rounded-[inherit] overflow-hidden z-10"
    >
      {!isCompleted && (
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          rx={radiusPx}
          ry={radiusPx}
          fill="none"
          stroke="rgba(229, 169, 59, 0.16)"
          strokeWidth={4.5}
        />
      )}
      <rect
        x="0"
        y="0"
        width="100%"
        height="100%"
        rx={radiusPx}
        ry={radiusPx}
        fill="none"
        pathLength={100}
        strokeDasharray={100}
        strokeDashoffset={strokeDashoffset}
        stroke={isCompleted ? '#10b981' : 'var(--accent-gold)'}
        strokeWidth={4.5}
        className="transition-[stroke-dashoffset] duration-500 ease-out"
      />
    </svg>
  );
}
