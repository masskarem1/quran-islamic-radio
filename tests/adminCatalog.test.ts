import { describe, expect, it } from 'vitest';
import { MASPERO_STATIONS } from '../src/data/masperoStations';
import {
  applyAdminCatalog,
  EMPTY_ADMIN_CATALOG,
  isAdminEntryUrl,
  moveItemInOrder,
  reorderListByDrag,
  sanitizeAdminCatalog,
  type AdminCatalogConfig,
} from '../src/utils/adminCatalog';

describe('adminCatalog', () => {
  it('sanitizes valid entries including SoundCloud and drops unsafe URLs or invalid items', () => {
    const clean = sanitizeAdminCatalog({
      version: 1,
      updatedAt: '2026-12-17T16:00:00.000Z',
      addedStations: [
        {
          id: 'admin-valid-sc',
          nameAr: 'صلاة على النبي',
          nameEn: 'Salawat',
          category: 'adhkar',
          streamType: 'soundcloud',
          streamUrl: 'https://soundcloud.com/tamer-hamowda/100-by-khattab-mp3-193743887',
          bitrate: 128,
        },
        {
          id: 'admin-bad-js-url',
          nameAr: 'سيئة',
          category: 'islamic',
          streamType: 'audio',
          streamUrl: 'javascript:alert(1)',
        },
        {
          id: 'invalid id with spaces!',
          nameAr: 'bad id',
          category: 'quran',
          streamType: 'audio',
          streamUrl: 'https://example.com/live.mp3',
        },
      ],
      editedStations: {
        'eg-hussary': {
          nameAr: 'إذاعة الحصري - معدلة',
          category: 'quran',
        },
        'bad id': {
          nameAr: 'should drop',
        },
      },
      hiddenIds: ['eg-mustafa', 'eg-mustafa', 'bad id'],
      pinnedOrder: ['admin-valid-sc', 'eg-hussary', 'eg-hussary'],
    });

    expect(clean.addedStations).toHaveLength(1);
    expect(clean.addedStations[0]).toMatchObject({
      id: 'admin-valid-sc',
      streamType: 'soundcloud',
      isCustom: false,
    });
    expect(clean.editedStations).toEqual({
      'eg-hussary': { nameAr: 'إذاعة الحصري - معدلة', category: 'quran' },
    });
    expect(clean.hiddenIds).toEqual(['eg-mustafa']);
    expect(clean.pinnedOrder).toEqual(['admin-valid-sc', 'eg-hussary']);
  });

  it('preserves base stations identically when config is empty and applies add/edit/hide/pin overrides cleanly', () => {
    expect(applyAdminCatalog(MASPERO_STATIONS, EMPTY_ADMIN_CATALOG)).toEqual(
      MASPERO_STATIONS
    );

    const config: AdminCatalogConfig = {
      version: 1,
      updatedAt: '2026-12-17T16:05:00.000Z',
      addedStations: [
        {
          id: 'admin-global-1',
          nameAr: 'قناة جديدة',
          nameEn: 'Global New',
          descriptionAr: 'وصف',
          descriptionEn: 'Description',
          category: 'quran',
          streamType: 'audio',
          streamUrl: 'https://cdn.example.com/quran.mp3',
        },
      ],
      editedStations: {
        'eg-hussary': {
          nameEn: 'Al-Husary Edited',
        },
      },
      hiddenIds: ['eg-mustafa'],
      pinnedOrder: ['eg-hussary', 'adhkar-salawat-100'],
    };

    const result = applyAdminCatalog(MASPERO_STATIONS, config);
    expect(result.map((s) => s.id)).toEqual([
      'eg-hussary',
      'adhkar-salawat-100',
      'admin-global-1',
      'maspero-7',
      'sa-sunnah-tv',
    ]);
    expect(result[0]?.nameEn).toBe('Al-Husary Edited');
    expect(result.some((s) => s.id === 'eg-mustafa')).toBe(false);
  });

  it('reorders items accurately with moveItemInOrder and reorderListByDrag', () => {
    const start = ['a', 'b', 'c', 'd'];
    expect(moveItemInOrder(start, 'c', 'up')).toEqual(['a', 'c', 'b', 'd']);
    expect(moveItemInOrder(start, 'c', 'down')).toEqual(['a', 'b', 'd', 'c']);
    expect(moveItemInOrder(start, 'd', 'top')).toEqual(['d', 'a', 'b', 'c']);
    expect(reorderListByDrag(start, 'd', 'b')).toEqual(['a', 'd', 'b', 'c']);
  });

  it('recognizes only hidden admin entry URLs without false positives', () => {
    expect(isAdminEntryUrl({ pathname: '/admin', search: '', hash: '' })).toBe(true);
    expect(isAdminEntryUrl({ pathname: '/admin/', search: '', hash: '' })).toBe(true);
    expect(isAdminEntryUrl({ pathname: '/', search: '?admin=1', hash: '' })).toBe(true);
    expect(isAdminEntryUrl({ pathname: '/', search: '', hash: '#admin' })).toBe(true);

    expect(isAdminEntryUrl({ pathname: '/', search: '', hash: '' })).toBe(false);
    expect(isAdminEntryUrl({ pathname: '/', search: '?station=maspero-7', hash: '' })).toBe(false);
    expect(isAdminEntryUrl({ pathname: '/radio', search: '?admin=0', hash: '' })).toBe(false);
  });
});
