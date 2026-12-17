export type StationCategory =
  | 'quran'
  | 'tafsir'
  | 'adhkar'
  | 'islamic'
  | 'translations'
  | 'custom';

export type FilterCategory = 'all' | 'favorites' | StationCategory;

export type StreamType =
  | 'audio'
  | 'hls'
  | 'dailymotion'
  | 'soundcloud'
  | 'maspero-portal';

export type StationSource =
  | 'maspero'
  | 'egypt'
  | 'mp3quran'
  | 'radiobrowser'
  | 'custom';

export interface Station {
  id: string;
  masperoId?: number;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category: StationCategory;
  streamType: StreamType;
  dailymotionId?: string;
  streamUrl?: string;
  masperoUrl?: string;
  logoUrl?: string;
  isCustom?: boolean;
  country?: string;
  bitrate?: number;
  source?: StationSource;
}

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'ad' | 'error';

export type Language = 'ar' | 'en';

export type Theme = 'dark' | 'light';
