import { useEffect, useState } from 'react';
import { Radio } from 'lucide-react';
import type { Language, Station } from '../types/radio';

interface StationLogoProps {
  station: Station;
  language: Language;
  sizeClass?: string;
  isLive?: boolean;
}

export function StationLogo({
  station,
  language,
  sizeClass = 'w-14 h-14',
  isLive = false,
}: StationLogoProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [station.logoUrl]);

  const label = language === 'ar' ? station.nameAr : station.nameEn;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] flex items-center justify-center ${sizeClass} ${
        isLive ? 'live-halo border-[var(--accent-gold)]' : ''
      }`}
    >
      {station.logoUrl && !failed ? (
        <img
          key={station.logoUrl}
          src={station.logoUrl}
          alt={label}
          referrerPolicy="no-referrer"
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[var(--accent-gold-soft)] to-transparent text-[var(--accent-gold)]">
          <Radio className="w-6 h-6" />
        </div>
      )}
    </div>
  );
}
