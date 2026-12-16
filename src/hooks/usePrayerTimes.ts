import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocalStorage } from './useLocalStorage';

export type PrayerName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export type DayPeriod = 'fajr_morning' | 'midday' | 'asr_evening' | 'night';

export interface PrayerCityOption {
  id: string;
  nameAr: string;
  nameEn: string;
  city: string;
  country: string;
  method: number;
  timeZone: string;
}

export const PRESET_PRAYER_CITIES: PrayerCityOption[] = [
  { id: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', city: 'Cairo', country: 'Egypt', method: 5, timeZone: 'Africa/Cairo' },
  { id: 'alexandria', nameAr: 'الإسكندرية', nameEn: 'Alexandria', city: 'Alexandria', country: 'Egypt', method: 5, timeZone: 'Africa/Cairo' },
  { id: 'makkah', nameAr: 'مكة المكرمة', nameEn: 'Makkah', city: 'Makkah', country: 'Saudi Arabia', method: 4, timeZone: 'Asia/Riyadh' },
  { id: 'madinah', nameAr: 'المدينة المنورة', nameEn: 'Madinah', city: 'Madinah', country: 'Saudi Arabia', method: 4, timeZone: 'Asia/Riyadh' },
  { id: 'riyadh', nameAr: 'الرياض', nameEn: 'Riyadh', city: 'Riyadh', country: 'Saudi Arabia', method: 4, timeZone: 'Asia/Riyadh' },
  { id: 'dubai', nameAr: 'دبي', nameEn: 'Dubai', city: 'Dubai', country: 'UAE', method: 16, timeZone: 'Asia/Dubai' },
  { id: 'kuwait', nameAr: 'الكويت', nameEn: 'Kuwait', city: 'Kuwait City', country: 'Kuwait', method: 9, timeZone: 'Asia/Kuwait' },
  { id: 'amman', nameAr: 'عمّان', nameEn: 'Amman', city: 'Amman', country: 'Jordan', method: 23, timeZone: 'Asia/Amman' },
  { id: 'istanbul', nameAr: 'إسطنبول', nameEn: 'Istanbul', city: 'Istanbul', country: 'Turkey', method: 13, timeZone: 'Europe/Istanbul' },
  { id: 'london', nameAr: 'لندن', nameEn: 'London', city: 'London', country: 'UK', method: 3, timeZone: 'Europe/London' },
  { id: 'newyork', nameAr: 'نيويورك', nameEn: 'New York', city: 'New York', country: 'USA', method: 2, timeZone: 'America/New_York' },
];

export type PrayerTimingsMap = Record<PrayerName, string>;

interface CachedPrayerData {
  dateKey: string;
  cityKey: string;
  timings: PrayerTimingsMap;
  hijriDate?: string;
  timeZone?: string;
}

export interface ZonedClockParts {
  dateKey: string;
  hour: number;
  minute: number;
  second: number;
  isFriday: boolean;
}

const PRAYER_CACHE_KEY = 'quran_radio_prayers_v1';
const ORDERED_PRAYERS: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export function getClockPartsInTimeZone(date: Date, timeZone: string): ZonedClockParts {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
      weekday: 'short',
    }).formatToParts(date);

    const map: Record<string, string> = {};
    for (const part of parts) {
      if (part.type !== 'literal') {
        map[part.type] = part.value;
      }
    }

    const year = map.year || String(date.getFullYear());
    const month = map.month || String(date.getMonth() + 1).padStart(2, '0');
    const day = map.day || String(date.getDate()).padStart(2, '0');
    const hour = Number.parseInt(map.hour ?? '0', 10) % 24;
    const minute = Number.parseInt(map.minute ?? '0', 10);
    const second = Number.parseInt(map.second ?? '0', 10);

    return {
      dateKey: `${year}-${month}-${day}`,
      hour: Number.isFinite(hour) ? hour : date.getHours(),
      minute: Number.isFinite(minute) ? minute : date.getMinutes(),
      second: Number.isFinite(second) ? second : date.getSeconds(),
      isFriday: map.weekday === 'Fri',
    };
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return {
      dateKey: `${y}-${m}-${d}`,
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
      isFriday: date.getDay() === 5,
    };
  }
}

function parseTimeToMinutes(hhmm: string): number {
  const clean = hhmm.split(' ')[0].trim();
  const [hStr, mStr] = clean.split(':');
  const h = Number.parseInt(hStr || '0', 10);
  const m = Number.parseInt(mStr || '0', 10);
  return h * 60 + m;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function computeNextPrayerState(
  timings: PrayerTimingsMap | null,
  clock: ZonedClockParts
): {
  nextPrayer: PrayerName | null;
  nextPrayerTime: string | null;
  countdown: string;
  currentPeriod: DayPeriod;
  isFriday: boolean;
} {
  const { hour, minute, second, isFriday } = clock;
  let currentPeriod: DayPeriod = 'night';
  if (hour >= 4 && hour < 11) currentPeriod = 'fajr_morning';
  else if (hour >= 11 && hour < 15) currentPeriod = 'midday';
  else if (hour >= 15 && hour < 19) currentPeriod = 'asr_evening';
  else currentPeriod = 'night';

  if (!timings) {
    return {
      nextPrayer: null,
      nextPrayerTime: null,
      countdown: '--:--:--',
      currentPeriod,
      isFriday,
    };
  }

  const nowSecOfDay = hour * 3600 + minute * 60 + second;

  let nextPrayer: PrayerName = 'Fajr';
  let nextSeconds = parseTimeToMinutes(timings.Fajr) * 60 + 24 * 3600;

  for (const p of ORDERED_PRAYERS) {
    const pSec = parseTimeToMinutes(timings[p]) * 60;
    if (pSec > nowSecOfDay) {
      nextPrayer = p;
      nextSeconds = pSec;
      break;
    }
  }

  const diffSeconds = Math.max(0, nextSeconds - nowSecOfDay);

  return {
    nextPrayer,
    nextPrayerTime: timings[nextPrayer],
    countdown: formatCountdown(diffSeconds),
    currentPeriod,
    isFriday,
  };
}

function loadPrayerCache(dateKey: string, cityKey: string): CachedPrayerData | null {
  try {
    const raw = window.localStorage.getItem(PRAYER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPrayerData;
    if (parsed.dateKey === dateKey && parsed.cityKey === cityKey && parsed.timings) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function usePrayerTimes(onAdhanArrived?: (prayer: PrayerName) => void) {
  const [selectedCityId, setSelectedCityId] = useLocalStorage<string>(
    'quran_radio_prayer_city',
    'cairo'
  );
  const [autoPauseAtAdhan, setAutoPauseAtAdhan] = useLocalStorage<boolean>(
    'quran_radio_auto_adhan_pause',
    false
  );
  const [timings, setTimings] = useState<PrayerTimingsMap | null>(null);
  const [hijriDate, setHijriDate] = useState<string | null>(null);
  const [apiTimeZoneState, setApiTimeZoneState] = useState<{
    cityId: string;
    tz: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const onAdhanRef = useRef(onAdhanArrived);
  onAdhanRef.current = onAdhanArrived;
  const triggeredAdhanKeyRef = useRef<string | null>(null);

  const selectedCity = useMemo(
    () =>
      PRESET_PRAYER_CITIES.find((c) => c.id === selectedCityId) ??
      PRESET_PRAYER_CITIES[0],
    [selectedCityId]
  );

  const activeTimeZone =
    apiTimeZoneState?.cityId === selectedCity.id
      ? apiTimeZoneState.tz
      : selectedCity.timeZone;

  const cityClock = useMemo(
    () => getClockPartsInTimeZone(now, activeTimeZone),
    [activeTimeZone, now]
  );

  // Fetch prayer timings for selected city (and refresh automatically if date rolls over)
  useEffect(() => {
    let cancelled = false;
    const dateKey = getClockPartsInTimeZone(new Date(), selectedCity.timeZone).dateKey;
    const cached = loadPrayerCache(dateKey, selectedCity.id);
    if (cached) {
      setTimings(cached.timings);
      setHijriDate(cached.hijriDate ?? null);
      if (cached.timeZone) {
        setApiTimeZoneState({ cityId: selectedCity.id, tz: cached.timeZone });
      }
      return;
    }

    setIsLoading(true);
    const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(
      selectedCity.city
    )}&country=${encodeURIComponent(selectedCity.country)}&method=${selectedCity.method}`;

    fetch(url)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const rawTimings = json?.data?.timings;
        if (!rawTimings) return;

        const cleanTimings: PrayerTimingsMap = {
          Fajr: String(rawTimings.Fajr).split(' ')[0],
          Dhuhr: String(rawTimings.Dhuhr).split(' ')[0],
          Asr: String(rawTimings.Asr).split(' ')[0],
          Maghrib: String(rawTimings.Maghrib).split(' ')[0],
          Isha: String(rawTimings.Isha).split(' ')[0],
        };

        const hijri = json?.data?.date?.hijri;
        const hijriText = hijri
          ? `${hijri.day} ${hijri.month?.ar ?? hijri.month?.en ?? ''} ${hijri.year}`
          : undefined;

        const resolvedTz =
          typeof json?.data?.meta?.timezone === 'string' &&
          json.data.meta.timezone.trim()
            ? json.data.meta.timezone.trim()
            : selectedCity.timeZone;

        setTimings(cleanTimings);
        setHijriDate(hijriText ?? null);
        setApiTimeZoneState({ cityId: selectedCity.id, tz: resolvedTz });

        try {
          const payload: CachedPrayerData = {
            dateKey: getClockPartsInTimeZone(new Date(), resolvedTz).dateKey,
            cityKey: selectedCity.id,
            timings: cleanTimings,
            hijriDate: hijriText,
            timeZone: resolvedTz,
          };
          window.localStorage.setItem(PRAYER_CACHE_KEY, JSON.stringify(payload));
        } catch {
          // ignore
        }
      })
      .catch(() => {
        // Silent failure — prayer companion stays optional
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cityClock.dateKey, selectedCity]);

  // 1-second clock tick for live countdown & Adhan detection
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const computed = useMemo(
    () => computeNextPrayerState(timings, cityClock),
    [cityClock, timings]
  );

  // Check for exact Adhan minute trigger in the selected city's timezone
  useEffect(() => {
    if (!autoPauseAtAdhan || !timings) return;

    const currentHHMM = `${String(cityClock.hour).padStart(2, '0')}:${String(
      cityClock.minute
    ).padStart(2, '0')}`;

    for (const prayer of ORDERED_PRAYERS) {
      if (timings[prayer] === currentHHMM && cityClock.second <= 5) {
        const triggerKey = `${cityClock.dateKey}-${selectedCity.id}-${prayer}`;
        if (triggeredAdhanKeyRef.current !== triggerKey) {
          triggeredAdhanKeyRef.current = triggerKey;
          onAdhanRef.current?.(prayer);
        }
      }
    }
  }, [autoPauseAtAdhan, cityClock, selectedCity.id, timings]);

  const toggleAutoPauseAtAdhan = useCallback(() => {
    setAutoPauseAtAdhan((prev) => !prev);
  }, [setAutoPauseAtAdhan]);

  const isRamadan = /رمضان|ramadan/i.test(hijriDate ?? '');

  return {
    selectedCity,
    selectedCityId,
    setSelectedCityId,
    timings,
    hijriDate,
    isRamadan,
    isLoading,
    autoPauseAtAdhan,
    toggleAutoPauseAtAdhan,
    ...computed,
  };
}
