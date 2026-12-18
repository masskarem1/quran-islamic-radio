import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { OfflineLibraryModal } from '../src/components/OfflineLibraryModal';
import { MASPERO_STATIONS } from '../src/data/masperoStations';
import { TRANSLATIONS } from '../src/i18n/translations';
import {
  formatByteSize,
  isOfflineDownloadable,
  type OfflineAudioMeta,
} from '../src/utils/offlineAudioStore';

describe('offlineAudioStore & OfflineLibraryModal', () => {
  it('identifies recorded Quran & direct file MP3s as downloadable while excluding live radio & embeds', () => {
    expect(
      isOfflineDownloadable({
        ...MASPERO_STATIONS[0],
        id: 'recorded-quran-v1-1',
        streamType: 'audio',
        streamUrl: 'https://server8.mp3quran.net/afs/001.mp3',
      })
    ).toBe(true);

    expect(
      isOfflineDownloadable({
        ...MASPERO_STATIONS[0],
        id: 'admin-lecture-1',
        streamType: 'audio',
        streamUrl: 'https://archive.org/download/sample/lecture.mp3',
      })
    ).toBe(true);

    // Live broadcast radio station must not be downloadable
    expect(isOfflineDownloadable(MASPERO_STATIONS[0])).toBe(false);

    // SoundCloud embed cannot be downloaded directly
    const salawat = MASPERO_STATIONS.find((s) => s.id === 'adhkar-salawat-100')!;
    expect(isOfflineDownloadable(salawat)).toBe(false);
  });

  it('formats byte sizes cleanly with Latin digits', () => {
    expect(formatByteSize(0)).toBe('0 B');
    expect(formatByteSize(800 * 1024)).toBe('800 KB');
    expect(formatByteSize(12.4 * 1024 * 1024)).toBe('12.4 MB');
    expect(formatByteSize(1.5 * 1024 * 1024 * 1024)).toBe('1.50 GB');
  });

  it('renders OfflineLibraryModal in both populated offline state and empty state', () => {
    const emptyHtml = renderToStaticMarkup(
      createElement(OfflineLibraryModal, {
        t: TRANSLATIONS.en,
        language: 'en',
        isOpen: true,
        isOnline: false,
        savedTracks: [],
        totalSizeBytes: 0,
        activeStationId: '',
        status: 'idle',
        onPlayTrack: vi.fn(),
        onRemoveTrack: vi.fn(),
        onClearAll: vi.fn(),
        onClose: vi.fn(),
      })
    );

    expect(emptyHtml).toContain('Offline Library');
    expect(emptyHtml).toContain('No offline downloads yet');
    expect(emptyHtml).toContain('You are currently offline');

    const sampleMeta: OfflineAudioMeta = {
      id: 'recorded-quran-afs-1',
      station: {
        ...MASPERO_STATIONS[0],
        id: 'recorded-quran-afs-1',
        nameAr: 'سورة الفاتحة',
        nameEn: 'Surah Al-Fatihah',
        descriptionAr: 'مشاري العفاسي',
        descriptionEn: 'Mishary Alafasy',
        streamType: 'audio',
        streamUrl: 'https://server8.mp3quran.net/afs/001.mp3',
      },
      sizeBytes: 1_572_864,
      contentType: 'audio/mpeg',
      savedAt: '2026-12-18T11:30:00.000Z',
    };

    const populatedHtml = renderToStaticMarkup(
      createElement(OfflineLibraryModal, {
        t: TRANSLATIONS.en,
        language: 'en',
        isOpen: true,
        isOnline: false,
        savedTracks: [sampleMeta],
        totalSizeBytes: sampleMeta.sizeBytes,
        activeStationId: sampleMeta.id,
        status: 'playing',
        onPlayTrack: vi.fn(),
        onRemoveTrack: vi.fn(),
        onClearAll: vi.fn(),
        onClose: vi.fn(),
      })
    );

    expect(populatedHtml).toContain('Surah Al-Fatihah');
    expect(populatedHtml).toContain('1.5 MB');
    expect(populatedHtml).toContain('1 saved');
  });
});
