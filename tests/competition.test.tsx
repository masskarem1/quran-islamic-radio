import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CompetitionModal } from '../src/components/CompetitionModal';
import { RecordedQuranSection } from '../src/components/RecordedQuranSection';
import { MASPERO_STATIONS } from '../src/data/masperoStations';
import { getFallbackQuizQuestions } from '../src/data/knowledgeQuizBank';
import { TRANSLATIONS } from '../src/i18n/translations';
import {
  classifyStationTrack,
  computeBalancedTracksCount,
  computeEarnedBadges,
  computeSurahProgressPercent,
  computeTotalWeeklyPoints,
  extractSurahNumberFromStationId,
  formatCompetitorPublicName,
  getCompetitionWeekKey,
  getListeningMultiplier,
  KNOWLEDGE_TRACK_IDS,
  mergeSurahProgressSample,
} from '../src/utils/competitionEngine';
import {
  buildProfileBackup,
  parseAndValidateProfileBackup,
} from '../src/utils/profileBackup';

describe('competitionEngine', () => {
  it('classifies stations accurately into the 4 knowledge tracks', () => {
    expect(
      classifyStationTrack({
        id: 'recorded-quran-alafasy-surah-18',
        category: 'quran',
        nameAr: 'سورة الكهف',
        nameEn: 'Surah Al-Kahf',
        descriptionAr: '',
        descriptionEn: '',
      })
    ).toBe('quran');

    expect(
      classifyStationTrack({
        id: 'mp3quran-tafsir-1',
        category: 'tafsir',
        nameAr: 'تفسير السعدي',
        nameEn: 'Tafsir Al-Sadi',
        descriptionAr: 'تفسير القرآن الكريم',
        descriptionEn: '',
      })
    ).toBe('tafsir');

    expect(
      classifyStationTrack({
        id: 'hadith-bukhari',
        category: 'islamic',
        nameAr: 'صحيح البخاري وصحيح مسلم',
        nameEn: 'Sahih Al-Bukhari',
        descriptionAr: 'أحاديث نبوية صحيحة',
        descriptionEn: '',
      })
    ).toBe('hadith');

    expect(
      classifyStationTrack({
        id: 'seerah-prophets',
        category: 'islamic',
        nameAr: 'السيرة النبوية وقصص الأنبياء والفقه',
        nameEn: 'Prophetic Seerah & Fiqh',
        descriptionAr: '',
        descriptionEn: '',
      })
    ).toBe('seerah_fiqh');
  });

  it('rolls over competition week cleanly at Friday 00:00 Africa/Cairo time', () => {
    // 2026-12-10T21:30:00Z = Thursday 23:30 in Africa/Cairo (UTC+2) -> Friday 2026-12-04
    const thursdayNightCairo = new Date('2026-12-10T21:30:00Z');
    expect(getCompetitionWeekKey(thursdayNightCairo)).toBe('2026-12-04');

    // 2026-12-10T22:30:00Z = Friday 00:30 in Africa/Cairo (UTC+2) -> Friday 2026-12-11
    const fridayAfterMidnightCairo = new Date('2026-12-10T22:30:00Z');
    expect(getCompetitionWeekKey(fridayAfterMidnightCairo)).toBe('2026-12-11');
  });

  it('computes Fajr Bakoor and Friday multipliers correctly', () => {
    expect(
      getListeningMultiplier({ currentPeriod: 'fajr_morning', isFriday: false }).multiplier
    ).toBe(1.5);
    expect(
      getListeningMultiplier({ currentPeriod: 'midday', isFriday: true }).multiplier
    ).toBe(1.5);
    expect(
      getListeningMultiplier({ currentPeriod: 'fajr_morning', isFriday: true }).multiplier
    ).toBe(2.0);
    expect(
      getListeningMultiplier({ currentPeriod: 'night', isFriday: false }).multiplier
    ).toBe(1.0);
  });

  it('awards Balanced Scholar crown (+200 pts) only when all 4 tracks have >= 15 min', () => {
    const threeTracksOnly = {
      quran: 1200,
      tafsir: 900,
      hadith: 900,
      seerah_fiqh: 600,
    };
    expect(computeBalancedTracksCount(threeTracksOnly)).toBe(3);
    expect(
      computeTotalWeeklyPoints({
        weeklyListeningPoints: 100,
        weeklyBonusPoints: 50,
        weeklyTrackSeconds: threeTracksOnly,
      })
    ).toBe(150);

    const allFourBalanced = {
      quran: 3600,
      tafsir: 1800,
      hadith: 1800,
      seerah_fiqh: 1800,
    };
    expect(computeBalancedTracksCount(allFourBalanced)).toBe(4);
    expect(
      computeTotalWeeklyPoints({
        weeklyListeningPoints: 100,
        weeklyBonusPoints: 50,
        weeklyTrackSeconds: allFourBalanced,
      })
    ).toBe(350);

    const earned = computeEarnedBadges({
      weeklyTrackSeconds: allFourBalanced,
      allTimeTrackSeconds: allFourBalanced,
      bakoorSecondsThisWeek: 900,
      fridayKahfRewarded: true,
      streakDays: 7,
      completedSurahsCount: 12,
      khatmahCount: 1,
    });
    expect(earned).toContain('jami_uloom');
    expect(earned).toContain('bakoor');
    expect(earned).toContain('friday_kahf');
    expect(earned).toContain('streak_7');
    expect(earned).toContain('khatmah_star');
  });

  it('extracts Surah number from recorded Quran station IDs', () => {
    expect(extractSurahNumberFromStationId('recorded-quran-afs-surah-18')).toBe(18);
    expect(extractSurahNumberFromStationId('recorded-quran-husr-1-surah-114')).toBe(114);
    expect(extractSurahNumberFromStationId('maspero-quran-live')).toBeNull();
  });

  it('masks display name in Sincerity/Hidden mode', () => {
    expect(formatCompetitorPublicName('أحمد', true, '342', 'ar')).toBe(
      'طالب علم خفي #342'
    );
    expect(formatCompetitorPublicName('Ahmed', true, '342', 'en')).toBe(
      'Hidden Seeker #342'
    );
    expect(formatCompetitorPublicName('أبو عبد الله', false, '342', 'ar')).toBe(
      'أبو عبد الله'
    );
  });
});

describe('knowledgeQuizBank', () => {
  it('provides 3 valid questions for all 4 tracks in Arabic and English', () => {
    for (const track of KNOWLEDGE_TRACK_IDS) {
      for (const lang of ['ar', 'en'] as const) {
        const questions = getFallbackQuizQuestions(track, lang, 3, 'test-seed');
        expect(questions).toHaveLength(3);
        for (const q of questions) {
          expect(q.track).toBe(track);
          expect(q.question.length).toBeGreaterThan(5);
          expect(q.options).toHaveLength(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThanOrEqual(3);
          expect(q.explanation.length).toBeGreaterThan(5);
        }
      }
    }
  });
});

describe('competition backup & RecordedQuranSection Khatmah', () => {
  it('preserves and sanitizes competition backup data', () => {
    const backup = buildProfileBackup({
      favorites: ['maspero-7'],
      customStations: [],
      stats: { dailyGoalMinutes: 30, dailySeconds: {}, stationSeconds: {} },
      preferences: {},
      competition: {
        displayName: '  عمر  ',
        isHiddenMode: true,
        optedInGlobal: true,
        allTimeTrackSeconds: { quran: 1800, tafsir: -5, hadith: 600, seerah_fiqh: 300 },
        completedSurahs: [1, 18, 18, 999, 114],
        khatmahCount: 2,
        listenedQiraatIds: ['asim'],
        totalQuizzesCompleted: 4,
        joinedHalaqahs: [
          { code: 'fajr99', name: 'صحبة الفجر', joinedAt: '2026-12-15T00:00:00Z' },
        ],
      },
    });

    const parsed = parseAndValidateProfileBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.competition?.displayName).toBe('عمر');
      expect(parsed.data.competition?.isHiddenMode).toBe(true);
      expect(parsed.data.competition?.completedSurahs).toEqual([1, 18, 114]);
      expect(parsed.data.competition?.allTimeTrackSeconds.tafsir).toBe(0);
      expect(parsed.data.competition?.joinedHalaqahs[0]?.code).toBe('FAJR99');
    }
  });

  it('renders Khatmah progress card in RecordedQuranSection', () => {
    const markup = renderToStaticMarkup(
      <RecordedQuranSection
        t={TRANSLATIONS.en}
        language="en"
        activeStationId=""
        status="idle"
        completedSurahs={[1, 18, 114]}
        khatmahCount={2}
        onToggleSurahCompleted={() => {}}
        onSelectRecording={() => {}}
      />
    );

    expect(markup).toContain('Completed 3 of 114 Surahs in current Khatmah');
    expect(markup).toContain('Completed Khatmahs: 2');
  });

  it('isolates Halaqah codes and hidden seeker tags in Arabic RTL via <bdi dir="ltr">', () => {
    const markup = renderToStaticMarkup(
      <CompetitionModal
        t={TRANSLATIONS.ar}
        language="ar"
        isOpen={true}
        initialTab="leaderboard"
        activeStation={MASPERO_STATIONS[0]}
        weeklyPoints={403}
        streakDays={8}
        tracksBalancedCount={1}
        weeklyTrackMinutes={{ quran: 30, tafsir: 0, hadith: 0, seerah_fiqh: 0 }}
        allTimeTrackMinutes={{ quran: 30, tafsir: 0, hadith: 0, seerah_fiqh: 0 }}
        badges={[]}
        completedSurahs={[1, 18]}
        khatmahCount={0}
        hasEarnedQuizRewardToday={false}
        multiplierInfo={{ multiplier: 1, isBakoor: false, isFridayBoost: false }}
        displayName=""
        isHiddenMode={true}
        optedInGlobal={true}
        memberTag="537"
        joinedHalaqahs={[
          { code: '84APST', name: 'صحبة الفجر', joinedAt: '2026-12-15T00:00:00Z' },
        ]}
        activeHalaqahCode="84APST"
        cloudSnapshot={{
          configured: true,
          halaqah: {
            code: '84APST',
            name: 'صحبة الفجر',
            leaderboard: [
              {
                rank: 1,
                memberTag: '537',
                displayName: '',
                isHidden: true,
                isSelf: true,
                weeklyPoints: 403,
                streakDays: 8,
                tracksBalancedCount: 1,
                badgesCount: 0,
                khatmahCount: 0,
              },
            ],
          },
        }}
        isCloudLoading={false}
        halaqahError={null}
        onClearHalaqahError={() => {}}
        onClearPendingInvite={() => {}}
        onRefreshCloud={() => {}}
        onUpdateProfile={async () => {}}
        onCreateHalaqah={async () => null}
        onJoinHalaqah={async () => null}
        onLeaveHalaqah={() => {}}
        onSelectHalaqah={() => {}}
        onToggleSurahCompleted={() => {}}
        onPlaySurahInRecorded={() => {}}
        onPlayTrack={() => {}}
        onRecordQuizCompletion={() => 0}
        onToast={() => {}}
        onClose={() => {}}
      />
    );

    expect(markup).toContain('<span>كود الحلقة:</span>');
    expect(markup).toContain('84APST</bdi>');
    expect(markup).toContain('<span>طالب علم خفي</span>');
    expect(markup).toContain('#537</bdi>');
    expect(markup).not.toMatch(/dir="ltr"[^>]*>كود الحلقة/);
  });

  it('tracks multi-session Surah progress cumulatively while ignoring forward-seek cheating', () => {
    const stationId = 'recorded-quran-afs-surah-2';

    // Session 1: 1800s of 5400s (33%)
    const s1 = mergeSurahProgressSample(undefined, {
      stationId,
      positionSeconds: 1800,
      durationSeconds: 5400,
      addedListenedSeconds: 1800,
    });
    expect(s1.newlyCompleted).toBe(false);
    expect(s1.next.listenedSeconds).toBe(1800);
    expect(computeSurahProgressPercent(s1.next, false)).toBe(33);

    // Session 2: resumes and listens another 1800s -> 3600s (67%)
    const s2 = mergeSurahProgressSample(s1.next, {
      stationId,
      positionSeconds: 3600,
      durationSeconds: 5400,
      addedListenedSeconds: 1800,
    });
    expect(s2.newlyCompleted).toBe(false);
    expect(s2.next.listenedSeconds).toBe(3600);
    expect(computeSurahProgressPercent(s2.next, false)).toBe(67);

    // Anti-seek check: user skips near the end (position 5390) with only 15s genuine listen
    const seekBypass = mergeSurahProgressSample(undefined, {
      stationId,
      positionSeconds: 5390,
      durationSeconds: 5400,
      addedListenedSeconds: 15,
    });
    expect(seekBypass.newlyCompleted).toBe(false);
    expect(seekBypass.next.listenedSeconds).toBe(15);

    // Session 3: finishes remaining 1700s -> 5300 / 5400 >= 97% -> completed!
    const s3 = mergeSurahProgressSample(s2.next, {
      stationId,
      positionSeconds: 5300,
      durationSeconds: 5400,
      addedListenedSeconds: 1700,
    });
    expect(s3.newlyCompleted).toBe(true);
    expect(s3.next.positionSeconds).toBe(0);
    expect(computeSurahProgressPercent(s3.next, true)).toBe(100);
  });

  it('scales partial Surah progress proportionally when switching reciters', () => {
    const firstReciter = mergeSurahProgressSample(undefined, {
      stationId: 'recorded-quran-reciterA-surah-2',
      positionSeconds: 3000,
      durationSeconds: 6000,
      addedListenedSeconds: 3000,
    });
    const switchedReciter = mergeSurahProgressSample(firstReciter.next, {
      stationId: 'recorded-quran-reciterB-surah-2',
      positionSeconds: 2200,
      durationSeconds: 4000,
      addedListenedSeconds: 200,
    });
    expect(switchedReciter.next.listenedSeconds).toBe(2200);
    expect(computeSurahProgressPercent(switchedReciter.next, false)).toBe(55);
  });

  it('renders 4-sided perimeter ring and inside-card time on partially listened Surahs', () => {
    const markup = renderToStaticMarkup(
      <RecordedQuranSection
        t={TRANSLATIONS.ar}
        language="ar"
        activeStationId=""
        status="idle"
        completedSurahs={[1]}
        surahProgress={{
          '2': {
            listenedSeconds: 2700,
            durationSeconds: 8100,
            positionSeconds: 2700,
            stationId: 'recorded-quran-afs-surah-2',
          },
        }}
        onToggleSurahCompleted={() => {}}
        onSelectRecording={() => {}}
      />
    );

    expect(markup).toContain('data-perimeter-pct="100"');
    expect(markup).toContain('data-perimeter-pct="33"');
    expect(markup).toContain('45:00');
    expect(markup).toContain('2:15:00');
    expect(markup).toContain('متبقي 1:30:00 (33%)');
    expect(markup).toContain('قيد السماع (1)');
  });

  it('round-trips surahProgress cleanly in profile backup', () => {
    const backup = buildProfileBackup({
      favorites: [],
      customStations: [],
      stats: { dailyGoalMinutes: 30, dailySeconds: {}, stationSeconds: {} },
      preferences: {},
      competition: {
        displayName: 'قارئ',
        isHiddenMode: false,
        optedInGlobal: true,
        allTimeTrackSeconds: { quran: 2700, tafsir: 0, hadith: 0, seerah_fiqh: 0 },
        completedSurahs: [1],
        surahProgress: {
          '2': {
            listenedSeconds: 2700,
            durationSeconds: 8100,
            positionSeconds: 2700,
            stationId: 'recorded-quran-afs-surah-2',
          },
          '999': {
            listenedSeconds: 100,
            durationSeconds: 200,
            positionSeconds: 100,
          },
        },
        khatmahCount: 0,
        listenedQiraatIds: [],
        totalQuizzesCompleted: 0,
        joinedHalaqahs: [],
      },
    });

    const parsed = parseAndValidateProfileBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.competition?.surahProgress?.['2']).toEqual({
        listenedSeconds: 2700,
        durationSeconds: 8100,
        positionSeconds: 2700,
        stationId: 'recorded-quran-afs-surah-2',
      });
      expect(parsed.data.competition?.surahProgress?.['999']).toBeUndefined();
    }
  });
});
