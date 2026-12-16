import { describe, expect, it } from 'vitest';
import { ADHKAR_ITEMS, TASBIH_PRESETS } from '../src/data/adhkarData';

describe('adhkarData authentic completeness', () => {
  it('contains complete Morning, Evening, After Prayer, and Sleep collections from Hisn al-Muslim', () => {
    const morning = ADHKAR_ITEMS.filter((i) => i.category === 'morning');
    const evening = ADHKAR_ITEMS.filter((i) => i.category === 'evening');
    const afterPrayer = ADHKAR_ITEMS.filter((i) => i.category === 'after_prayer');
    const sleep = ADHKAR_ITEMS.filter((i) => i.category === 'sleep');

    expect(morning.length).toBeGreaterThanOrEqual(22);
    expect(evening.length).toBeGreaterThanOrEqual(21);
    expect(afterPrayer.length).toBeGreaterThanOrEqual(15);
    expect(sleep.length).toBeGreaterThanOrEqual(14);
    expect(TASBIH_PRESETS.length).toBeGreaterThanOrEqual(6);
  });

  it('has unique IDs, valid counts, and authentic source references on every item', () => {
    const ids = new Set<string>();
    for (const item of ADHKAR_ITEMS) {
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(item.count).toBeGreaterThanOrEqual(1);
      expect(item.textAr.trim().length).toBeGreaterThan(5);
      expect(item.referenceAr.trim().length).toBeGreaterThan(2);
      expect(item.referenceEn.trim().length).toBeGreaterThan(2);
    }
  });

  it('includes complete un-truncated Quranic verses and surahs', () => {
    const kursis = ADHKAR_ITEMS.filter((i) => i.id.endsWith('-kursi'));
    expect(kursis.length).toBe(4);
    for (const k of kursis) {
      expect(k.textAr).toContain('وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ');
      expect(k.textAr).not.toContain('...');
    }

    const kafirun = ADHKAR_ITEMS.find((i) => i.id === 's-kafirun');
    expect(kafirun?.textAr).toContain('لَكُمْ دِينُكُمْ وَلِيَ دِينِ');

    const baqarahEnd = ADHKAR_ITEMS.find((i) => i.id === 's-baqarah-end');
    expect(baqarahEnd?.textAr).toContain('آمَنَ الرَّسُولُ');
    expect(baqarahEnd?.textAr).toContain('فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ');
  });
});
