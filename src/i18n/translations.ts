import type { FilterCategory, Language, PlaybackStatus, StreamType } from '../types/radio';
import type { PrayerName } from '../hooks/usePrayerTimes';
import type { SmartMoodId } from '../utils/arabicNormalize';
import type { CompetitionBadgeId, KnowledgeTrackId } from '../utils/competitionEngine';

export interface TranslationDictionary {
  appName: string;
  appSubtitle: string;
  searchPlaceholder: string;
  clearSearch: string;
  addStation: string;
  languageSwitch: string;
  toggleThemeDark: string;
  toggleThemeLight: string;
  shortcutsTitle: string;
  shortcutsButton: string;
  categories: Record<FilterCategory, string>;
  status: Record<PlaybackStatus, string>;
  streamTypes: Record<StreamType, string>;
  play: string;
  pause: string;
  previous: string;
  next: string;
  mute: string;
  unmute: string;
  volume: string;
  favoriteAdd: string;
  favoriteRemove: string;
  shareStation: string;
  shareCopiedToast: (name: string) => string;
  openOnMaspero: string;
  listenOnMasperoCta: string;
  openMiniWindow: string;
  closeMiniWindow: string;
  miniWindowOpenBadge: string;
  openInNewTab: string;
  popupBlockedNotice: string;
  openPip: string;
  closePip: string;
  pipActiveHint: string;
  masperoPortalStatus: string;
  masperoPortalNoticeTitle: string;
  masperoPortalNoticeBody: string;
  addCustomLinkHint: string;
  deleteCustom: string;
  liveMonitor: string;
  expandMonitor: string;
  compactMonitor: string;
  monitorIdleHint: string;
  monitorFallbackHint: string;
  audioWaveformLabel: string;
  sleepTimer: string;
  sleepOff: string;
  sleepMinutes: (m: number) => string;
  sleepRemaining: (formatted: string) => string;
  sleepExpiredToast: string;
  dismiss: string;
  backPressAgainToExit: string;
  recentlyPlayed: string;
  recordedQuranHeading: string;
  recordedQuranSubtitle: string;
  recordedQuranSource: string;
  recordedQuranRecitationLabel: string;
  recordedQuranReciterLabel: string;
  recordedQuranSurahLabel: string;
  recordedQuranPlaySelected: string;
  recordedQuranLoading: string;
  recordedQuranCatalogFallback: string;
  recordedQuranCount: (n: number) => string;
  recordedQuranOrderLabel: string;
  recordedQuranOrderReciterFirst: string;
  recordedQuranOrderSurahFirst: string;
  recordedQuranSearchReciterPlaceholder: string;
  recordedQuranSearchSurahPlaceholder: string;
  recordedQuranAutoRecitationNote: string;
  recordedQuranPickRecitationHint: (n: number) => string;
  recordedQuranQuickRecitersLabel: string;
  recordedQuranSurahPrefix: string;
  recordedQuranSurahsCount: (n: number) => string;
  recordedQuranSelectedSurahTitle: string;
  recordedQuranNoSurahMatch: string;
  recordedQuranNoReciterMatch: string;
  welcome: {
    greeting: string;
    title: string;
    subtitle: string;
    radioCardBadge: string;
    radioCardTitle: string;
    radioCardDesc: string;
    radioCardStats: (n: number) => string;
    radioCardCta: string;
    recordedCardBadge: string;
    recordedCardTitle: string;
    recordedCardDesc: string;
    recordedCardStats: string;
    recordedCardCta: string;
    navHome: string;
    navRadio: string;
    navRecorded: string;
  };
  allStationsHeading: string;
  stationsCount: (n: number) => string;
  loadingDirectory: string;
  refreshDirectory: string;
  directoryLoadedHint: (n: number) => string;
  directoryErrorHint: string;
  showingOf: (shown: number, total: number) => string;
  loadMore: (nextCount: number) => string;
  showAllStations: string;
  emptyTitle: string;
  emptySubtitle: string;
  resetFilters: string;
  onAir: string;
  modalAddTitle: string;
  modalAddSubtitle: string;
  fieldStationName: string;
  fieldStationNamePlaceholder: string;
  fieldStreamUrl: string;
  fieldStreamUrlPlaceholder: string;
  fieldCategory: string;
  fieldLogoUrl: string;
  fieldLogoUrlPlaceholder: string;
  detectedFormat: string;
  saveAndPlay: string;
  cancel: string;
  close: string;
  errors: {
    nameRequired: string;
    urlRequired: string;
    invalidUrl: string;
    playbackFailed: string;
  };
  shortcutsList: Array<{ keys: string[]; label: string }>;
  footerNote: string;
  smart: {
    installApp: string;
    aiAssistant: string;
    listeningStats: string;
    prayers: Record<PrayerName, string>;
    nextPrayerLabel: string;
    autoPauseAdhan: string;
    adhanPausedToast: (prayer: string) => string;
    autoFailoverLabel: string;
    failoverToast: (fromName: string, toName: string) => string;
    periodSuggestions: {
      morningTitle: string;
      eveningTitle: string;
      nightTitle: string;
      fridayTitle: string;
      playSuggestion: string;
    };
    moods: Record<SmartMoodId, string>;
    surpriseMe: string;
    clearMood: string;
    statsTitle: string;
    todayProgress: (mins: number, goal: number) => string;
    dailyGoalLabel: string;
    streakLabel: (days: number) => string;
    totalListenedLabel: (mins: number) => string;
    topRecitersLabel: string;
    noStatsYet: string;
    aiTitle: string;
    aiSubtitle: string;
    aiPlaceholder: string;
    aiSend: string;
    aiThinking: string;
    aiWelcome: string;
    aiCloudBadge: string;
    aiQuickPrompts: string[];
    visitors: {
      visitorsButton: string;
      modalTitle: string;
      modalSubtitle: string;
      today: string;
      thisMonth: string;
      thisYear: string;
      forever: string;
      uniqueVisitors: string;
      totalVisits: string;
      historyHeading: string;
      tabDaily: string;
      tabMonthly: string;
      tabYearly: string;
      refresh: string;
      timezoneNote: string;
      notConfigured: string;
      noHistoryYet: string;
      footerLiveCount: (today: string, forever: string) => string;
    };
  };
  pulse: {
    trendingHeading: string;
    trendingToday: string;
    trendingAllTime: string;
    playsCount: (n: number) => string;
    dataSaverLabel: string;
    dataSaverTooltip: string;
    dataSaverBadge: string;
    estimatedUsage: (mb: number) => string;
    reportBroken: string;
    reportedAlready: string;
    reportSuccessToast: (name: string) => string;
    reportAlreadyToast: (name: string) => string;
    reportedOfflineBadge: string;
  };
  seek: {
    sliderLabel: string;
    back: (seconds: number) => string;
    forward: (seconds: number) => string;
    recordedStatus: string;
    repeatOn: string;
    repeatOff: string;
    repeatMenuTitle: string;
    repeatOffOption: string;
    repeatInfiniteOption: string;
    repeatTimes: (count: number) => string;
    repeatCustomPlaceholder: string;
    repeatApplyBtn: string;
    repeatFinishedToast: (count: number) => string;
  };
  companion: {
    adhkarButton: string;
    adhkarTitle: string;
    adhkarSubtitle: string;
    tabMorning: string;
    tabEvening: string;
    tabAfterPrayer: string;
    tabSleep: string;
    tabTasbih: string;
    sourceAttribution: string;
    completedProgress: (done: number, total: number) => string;
    resetProgress: string;
    tapToCount: string;
    doneLabel: string;
    tasbihTarget: string;
    tasbihUnlimited: string;
    tasbihTodayTotal: (n: number) => string;
    tasbihTap: string;
    drivingModeButton: string;
    drivingModeTitle: string;
    drivingExit: string;
    wakeLockActive: string;
    voiceStart: string;
    voiceStop: string;
    voiceListening: string;
  };
  seasonal: {
    fridayReminder: string;
    ramadanBanner: string;
    suhoorLabel: string;
    iftarLabel: string;
  };
  backup: {
    title: string;
    subtitle: string;
    exportBtn: string;
    importBtn: string;
    exportSuccessToast: string;
    importSuccessToast: string;
    importErrorToast: string;
  };
  reminders: {
    buttonLabel: string;
    modalTitle: string;
    modalSubtitle: string;
    pushCardTitle: string;
    pushActiveDesc: string;
    pushOffDesc: string;
    pushBlockedDesc: string;
    pushUnsupportedDesc: string;
    iosInstallHint: string;
    enablePushBtn: string;
    disablePushBtn: string;
    schedulesTitle: string;
    slotMorning: string;
    slotEvening: string;
    slotNight: string;
    slotFriday: string;
    localGoalLabel: string;
    testBtn: string;
    testSentToast: string;
    testFailedToast: string;
    calendarTitle: string;
    calendarSubtitle: string;
    calendarTimeLabel: string;
    downloadIcsBtn: string;
    icsDownloadedToast: string;
    statusActive: string;
    statusOff: string;
    statusBlocked: string;
    statusLocalOnly: string;
  };
  competition: {
    buttonLabel: string;
    modalTitle: string;
    verseBanner: string;
    subtitle: string;
    weeklyPointsLabel: string;
    rankLabel: string;
    unrankedLabel: string;
    streakShort: (days: number) => string;
    multiplierBakoor: string;
    multiplierFriday: string;
    multiplierDouble: string;
    shareCardBtn: string;
    shareSuccessToast: string;
    shareDownloadToast: string;
    tabs: {
      tracks: string;
      leaderboard: string;
      khatmah: string;
      quiz: string;
    };
    communityPulseTitle: string;
    communityTodayMinutes: (mins: number, users: number) => string;
    communityWeekMinutes: (mins: number) => string;
    communityOfflineHint: string;
    tracks: Record<
      KnowledgeTrackId,
      {
        title: string;
        desc: string;
      }
    >;
    listenTrackBtn: string;
    weeklyMinsLabel: (m: number) => string;
    allTimeMinsLabel: (m: number) => string;
    crownBannerTitle: string;
    crownBannerDesc: (done: number) => string;
    crownEarnedBadge: string;
    badgesHeading: string;
    badges: Record<
      CompetitionBadgeId,
      {
        title: string;
        hint: string;
      }
    >;
    profileTitle: string;
    nicknamePlaceholder: string;
    saveProfileBtn: string;
    savedProfileBtn: string;
    profileSavedToast: string;
    hiddenModeLabel: string;
    hiddenModeDesc: string;
    optInGlobalLabel: string;
    halaqahTitle: string;
    halaqahSubtitle: string;
    createHalaqahPlaceholder: string;
    createHalaqahBtn: string;
    joinHalaqahPlaceholder: string;
    joinHalaqahBtn: string;
    yourHalaqahsLabel: string;
    halaqahCodeLabel: string;
    copyInviteBtn: string;
    copiedInviteBtn: string;
    inviteCopiedToast: string;
    leaveHalaqahBtn: string;
    halaqahEmpty: string;
    globalKnightsTitle: string;
    globalKnightsSubtitle: string;
    globalEmpty: string;
    youBadge: string;
    tracksBalancedChip: (done: number) => string;
    khatmahTitle: string;
    khatmahProgress: (done: number) => string;
    khatmahCompletedBadge: (count: number) => string;
    khatmahFilters: {
      all: string;
      inProgress: string;
      remaining: string;
      done: string;
    };
    khatmahMarkTooltip: string;
    khatmahUnmarkTooltip: string;
    khatmahPlaySurah: string;
    khatmahOpenArenaBtn: string;
    surahRemainingBadge: (remaining: string, pct: number) => string;
    surahCompletedShort: string;
    surahResumeToast: (surahName: string, fromTime: string, pct: number) => string;
    surahCompletedToast: (surahName: string) => string;
    surahPartialEndToast: (surahName: string, pct: number) => string;
    quizTitle: string;
    quizSubtitle: string;
    quizStartBtn: string;
    quizLoading: string;
    quizQuestionCounter: (current: number, total: number) => string;
    quizNextBtn: string;
    quizFinishBtn: string;
    quizRetryBtn: string;
    quizResultTitle: (score: number, total: number) => string;
    quizPointsEarned: (pts: number) => string;
    quizPracticeNote: string;
    idlePromptText: string;
    idlePromptConfirm: string;
    welcomeCardCta: string;
    welcomeSurahsChip: (done: number) => string;
    welcomePointsChip: (pts: number) => string;
  };
  admin: {
    loginTitle: string;
    loginSubtitle: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    loginButton: string;
    loggingIn: string;
    logoutButton: string;
    invalidPasswordError: string;
    rateLimitedError: string;
    notConfiguredNotice: string;
    networkError: string;
    sessionExpiredError: string;
    panelTitle: string;
    panelSubtitle: string;
    lastPublished: string;
    neverPublished: string;
    unsavedBanner: string;
    savePublishBtn: string;
    savingBtn: string;
    discardBtn: string;
    undoPublishBtn: string;
    exportBtn: string;
    importBtn: string;
    publishedToast: string;
    restoredPreviousToast: string;
    importedDraftToast: string;
    invalidImportToast: string;
    statsActive: string;
    statsPinned: string;
    statsAdded: string;
    statsEdited: string;
    statsHidden: string;
    statsBroken: string;
    tabs: {
      manage: string;
      add: string;
      reorder: string;
      broken: string;
      hidden: string;
    };
    searchPlaceholder: string;
    allCategories: string;
    sourceFilters: {
      all: string;
      added: string;
      edited: string;
      pinned: string;
    };
    badgeAdded: string;
    badgeEdited: string;
    badgePinned: string;
    testPlay: string;
    pinBtn: string;
    unpinBtn: string;
    editBtn: string;
    hideBtn: string;
    deleteBtn: string;
    restoreBtn: string;
    restoreAllBtn: string;
    loadMoreBtn: (remaining: number) => string;
    noMatches: string;
    editTitle: string;
    saveStationEdit: string;
    cancelEdit: string;
    addTitle: string;
    addSubtitle: string;
    nameArLabel: string;
    nameEnLabel: string;
    descArLabel: string;
    descEnLabel: string;
    streamUrlLabel: string;
    detectedTypeLabel: string;
    categoryLabel: string;
    logoUrlLabel: string;
    bitrateLabel: string;
    pinOnAddLabel: string;
    addSubmitBtn: string;
    addedStationToast: string;
    reorderHint: string;
    pinTop10StarterBtn: string;
    addStationToPinPlaceholder: string;
    moveTop: string;
    moveUp: string;
    moveDown: string;
    noPinnedEmpty: string;
    noBrokenEmpty: string;
    noHiddenEmpty: string;
  };
  offline: {
    buttonLabel: string;
    modalTitle: string;
    modalSubtitle: string;
    offlineBanner: string;
    onlineStatus: string;
    offlineStatus: string;
    saveOffline: string;
    savedOffline: string;
    downloadingPct: (pct: number) => string;
    cancelDownload: string;
    removeOffline: string;
    clearAll: string;
    confirmClearAll: string;
    storageUsed: (size: string) => string;
    savedCount: (count: number) => string;
    filterSaved: string;
    emptyTitle: string;
    emptySubtitle: string;
    searchPlaceholder: string;
    savedToast: (name: string) => string;
    removedToast: (name: string) => string;
    failedToast: string;
    quotaToast: string;
    clearedToast: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  ar: {
    appName: 'إذاعات القرآن والإسلام',
    appSubtitle: 'بث مباشر لإذاعة القرآن الكريم من القاهرة وجميع الإذاعات القرآنية والإسلامية',
    searchPlaceholder: 'ابحث عن قارئ أو إذاعة قرآنية...',
    clearSearch: 'مسح البحث',
    addStation: 'إضافة محطة',
    languageSwitch: 'EN',
    toggleThemeDark: 'الوضع الداكن',
    toggleThemeLight: 'الوضع الفاتح',
    shortcutsTitle: 'اختصارات لوحة المفاتيح',
    shortcutsButton: 'الاختصارات',
    categories: {
      all: 'الكل',
      favorites: 'المفضلة',
      quran: 'القرآن الكريم',
      tafsir: 'التفسير',
      adhkar: 'أذكار ورقية وسيرة',
      islamic: 'إسلامية ودينية',
      translations: 'ترجمة معاني القرآن',
      custom: 'محطاتي',
    },
    status: {
      idle: 'جاهز للبث',
      loading: 'جاري الاتصال بالبث...',
      playing: 'بث مباشر',
      paused: 'متوقف مؤقتاً',
      ad: 'فاصل إعلاني من المصدر',
      error: 'تعذر تشغيل البث',
    },
    streamTypes: {
      audio: 'بث مباشر',
      hls: 'HLS',
      dailymotion: 'Dailymotion',
      soundcloud: 'SoundCloud',
      'maspero-portal': 'بوابة ماسبيرو',
    },
    play: 'تشغيل',
    pause: 'إيقاف مؤقت',
    previous: 'المحطة السابقة',
    next: 'المحطة التالية',
    mute: 'كتم الصوت',
    unmute: 'إلغاء الكتم',
    volume: 'مستوى الصوت',
    favoriteAdd: 'إضافة إلى المفضلة',
    favoriteRemove: 'إزالة من المفضلة',
    shareStation: 'مشاركة الإذاعة',
    shareCopiedToast: (name) => `تم نسخ رابط «${name}» — يمكنك مشاركته الآن.`,
    openOnMaspero: 'المصدر على ماسبيرو',
    listenOnMasperoCta: 'افتح البث على ماسبيرو',
    openMiniWindow: 'تشغيل في نافذة مصغرة',
    closeMiniWindow: 'إغلاق النافذة المصغرة',
    miniWindowOpenBadge: 'النافذة المصغرة مفتوحة',
    openInNewTab: 'فتح في تبويب جديد',
    popupBlockedNotice:
      'تم حظر النافذة المنبثقة من المتصفح — اسمح بالنوافذ المنبثقة أو افتح البث في تبويب جديد.',
    openPip: 'نافذة عائمة (PiP)',
    closePip: 'إغلاق النافذة العائمة',
    pipActiveHint: 'المشغّل يعمل في النافذة العائمة',
    masperoPortalStatus: 'بث عبر بوابة ماسبيرو',
    masperoPortalNoticeTitle: 'البث متاح عبر الموقع الرسمي لماسبيرو',
    masperoPortalNoticeBody:
      'يقيّد مشغّل Dailymotion الخاص بماسبيرو التضمين الخارجي (DM016) ليقتصر التشغيل على نطاق maspero.eg.',
    addCustomLinkHint: 'أو أضف رابط بث مخصص',
    deleteCustom: 'حذف المحطة',
    liveMonitor: 'شاشة البث المباشر',
    expandMonitor: 'تكبير',
    compactMonitor: 'تصغير',
    monitorIdleHint: 'اضغط تشغيل لبدء البث المباشر للمحطة',
    monitorFallbackHint: 'المشغّل المدمج جاهز — اضغط داخل الإطار للتشغيل',
    audioWaveformLabel: 'بث صوتي مباشر',
    sleepTimer: 'مؤقت النوم',
    sleepOff: 'إيقاف المؤقت',
    sleepMinutes: (m) => `${m} دقيقة`,
    sleepRemaining: (formatted) => `يتوقف خلال ${formatted}`,
    sleepExpiredToast: 'انتهى مؤقت النوم وتم إيقاف البث مؤقتاً.',
    dismiss: 'إغلاق',
    backPressAgainToExit: 'اضغط رجوع مرة أخرى للخروج من التطبيق',
    recentlyPlayed: 'تم الاستماع إليها مؤخراً',
    recordedQuranHeading: 'تلاوات قرآنية مسجلة',
    recordedQuranSubtitle: 'اختر طريقة التصفح (القارئ أولاً أو السورة أولاً)، وانتقِ التلاوة عند تعددها ثم اضغط على كارت السورة.',
    recordedQuranSource: 'قائمة القراء على SurahQuran.com',
    recordedQuranRecitationLabel: 'التلاوة / الرواية',
    recordedQuranReciterLabel: 'القارئ',
    recordedQuranSurahLabel: 'السورة',
    recordedQuranPlaySelected: 'تشغيل التلاوة المختارة',
    recordedQuranLoading: 'جارٍ تحميل قائمة القراء...',
    recordedQuranCatalogFallback: 'تعذر تحميل بقية القراء؛ يمكنك الاستماع إلى مشاري العفاسي.',
    recordedQuranCount: (n) => `${n} قارئ متاح`,
    recordedQuranOrderLabel: 'طريقة الاختيار',
    recordedQuranOrderReciterFirst: 'القارئ أولاً',
    recordedQuranOrderSurahFirst: 'السورة أولاً',
    recordedQuranSearchReciterPlaceholder: 'ابحث عن اسم القارئ...',
    recordedQuranSearchSurahPlaceholder: 'ابحث باسم السورة أو رقمها...',
    recordedQuranAutoRecitationNote: 'تلاوة واحدة متاحة لهذا القارئ (تم اختيارها افتراضياً)',
    recordedQuranPickRecitationHint: (n) => `تتوفر ${n} تلاوات — اختر التلاوة المناسبة:`,
    recordedQuranQuickRecitersLabel: 'قراء مختارون',
    recordedQuranSurahPrefix: 'سورة',
    recordedQuranSurahsCount: (n) => `${n} سورة`,
    recordedQuranSelectedSurahTitle: 'السورة المختارة',
    recordedQuranNoSurahMatch: 'لا توجد سورة مطابقة لبحثك.',
    recordedQuranNoReciterMatch: 'لا يوجد قارئ مطابق لبحثك لهذه السورة.',
    welcome: {
      greeting: 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ',
      title: 'أهلاً بك في رحاب القرآن الكريم',
      subtitle:
        'اختر وجهتك بكل هدوء: استمع للبث الإذاعي المباشر على مدار الساعة، أو تصفّح السور المسجلة واختر قارئك وتلاوتك المفضلة.',
      radioCardBadge: 'بث مباشر 24 ساعة',
      radioCardTitle: 'المحطات الإذاعية',
      radioCardDesc:
        'إذاعة القرآن الكريم من القاهرة والحرمين ومئات القراء والتفسير والرقية مع التوقف التلقائي عند الأذان وتوفير الباقة.',
      radioCardStats: (n) => `أكثر من ${n} إذاعة مباشرة`,
      radioCardCta: 'دخول المحطات الإذاعية',
      recordedCardBadge: '114 سورة كاملة',
      recordedCardTitle: 'تلاوات قرآنية مسجلة',
      recordedCardDesc:
        'كروت لكل سورة مع حرية اختيار القارئ أو السورة أولاً، وانتقاء القراءة والرواية، وشريط تقديم وتأخير للمتابعة والمراجعة.',
      recordedCardStats: 'اختيار مرن • شريط تقديم وتأخير',
      recordedCardCta: 'تصفح التلاوات المسجلة',
      navHome: 'الرئيسية',
      navRadio: 'المحطات الإذاعية',
      navRecorded: 'تلاوات مسجلة',
    },
    allStationsHeading: 'المحطات الإذاعية',
    stationsCount: (n) => `${n} محطة`,
    loadingDirectory: 'جاري تحميل محطات القرآن والإسلامية من الويب...',
    refreshDirectory: 'تحديث الدليل',
    directoryLoadedHint: (n) => `تم تحميل ${n} محطة قرآنية وإسلامية من الويب`,
    directoryErrorHint: 'تعذر تحديث دليل الويب — يتم عرض المحطات المحفوظة.',
    showingOf: (shown, total) => `عرض ${shown} من ${total}`,
    loadMore: (nextCount) => `عرض المزيد (+${nextCount})`,
    showAllStations: 'عرض الكل',
    emptyTitle: 'لا توجد محطات مطابقة',
    emptySubtitle: 'جرّب تغيير كلمة البحث أو اختيار تصنيف آخر.',
    resetFilters: 'عرض جميع المحطات',
    onAir: 'على الهواء',
    modalAddTitle: 'إضافة محطة راديو مخصصة',
    modalAddSubtitle:
      'أضف رابط بث مباشر (MP3 / AAC / HLS .m3u8) أو رابط SoundCloud أو Dailymotion.',
    fieldStationName: 'اسم المحطة',
    fieldStationNamePlaceholder: 'مثال: إذاعة كلاسيكية',
    fieldStreamUrl: 'رابط البث',
    fieldStreamUrlPlaceholder: 'https://example.com/stream.m3u8 أو mp3',
    fieldCategory: 'التصنيف',
    fieldLogoUrl: 'رابط الشعار (اختياري)',
    fieldLogoUrlPlaceholder: 'https://example.com/logo.png',
    detectedFormat: 'نوع البث المكتشف',
    saveAndPlay: 'حفظ وتشغيل',
    cancel: 'إلغاء',
    close: 'إغلاق',
    errors: {
      nameRequired: 'يرجى إدخال اسم المحطة.',
      urlRequired: 'يرجى إدخال رابط البث.',
      invalidUrl: 'يرجى إدخال رابط يبدأ بـ http:// أو https://.',
      playbackFailed: 'تعذر تشغيل هذا البث حالياً. جرّب فتحه أو التحقق من الاتصال.',
    },
    shortcutsList: [
      { keys: ['Space'], label: 'تشغيل / إيقاف مؤقت' },
      { keys: ['M'], label: 'كتم / إلغاء كتم الصوت' },
      { keys: ['N', '→'], label: 'المحطة التالية' },
      { keys: ['P', '←'], label: 'المحطة السابقة' },
      { keys: ['↑', '↓'], label: 'رفع / خفض الصوت' },
      { keys: ['/'], label: 'التركيز على مربع البحث' },
      { keys: ['F'], label: 'إضافة / إزالة المحطة الحالية من المفضلة' },
      { keys: ['?'], label: 'عرض / إخفاء هذه النافذة' },
    ],
    footerNote: 'بث مباشر لإذاعة القرآن الكريم من القاهرة ودليل الإذاعات القرآنية والإسلامية',
    smart: {
      installApp: 'تثبيت التطبيق',
      aiAssistant: 'المساعد الذكي',
      listeningStats: 'إحصائياتي',
      prayers: {
        Fajr: 'الفجر',
        Dhuhr: 'الظهر',
        Asr: 'العصر',
        Maghrib: 'المغرب',
        Isha: 'العشاء',
      },
      nextPrayerLabel: 'الصلاة القادمة',
      autoPauseAdhan: 'إيقاف تلقائي عند الأذان',
      adhanPausedToast: (prayer) => `حان الآن موعد أذان ${prayer} — تم إيقاف البث مؤقتاً.`,
      autoFailoverLabel: 'تبديل تلقائي عند الانقطاع',
      failoverToast: (fromName, toName) =>
        `تعذر الاتصال بـ «${fromName}» — تم التحويل تلقائياً إلى «${toName}».`,
      periodSuggestions: {
        morningTitle: 'أذكار الصباح وتلاوة بداية اليوم',
        eveningTitle: 'أذكار المساء وتدبر المساء',
        nightTitle: 'تلاوة هادئة للسكينة والليل',
        fridayTitle: 'سورة الكهف وقراء مصر يوم الجمعة',
        playSuggestion: 'تشغيل المقترح',
      },
      moods: {
        calm: 'هادئة للسكينة والنوم',
        egyptian: 'قراء مصر الكبار',
        haramain: 'الحرمين الشريفين',
        memorization: 'للحفظ والمرتل',
        mujawwad: 'مجود',
        tafsir: 'تفسير وأذكار وسيرة',
      },
      surpriseMe: 'اختيار ذكي',
      clearMood: 'إلغاء الفلتر',
      statsTitle: 'متابعة وردك اليومي وإحصائيات الاستماع',
      todayProgress: (mins, goal) => `${mins} / ${goal} دقيقة اليوم`,
      dailyGoalLabel: 'الهدف اليومي',
      streakLabel: (days) => `${days} يوم متواصل`,
      totalListenedLabel: (mins) => `إجمالي الاستماع: ${mins} دقيقة`,
      topRecitersLabel: 'أكثر الإذاعات استماعاً',
      noStatsYet: 'ابدأ الاستماع لتظهر هنا إحصائياتك وأكثر القراء تفضيلاً.',
      aiTitle: 'المساعد الذكي للإذاعات القرآنية',
      aiSubtitle: 'اسأل عن أي قارئ، مزاج تلاوة، مواقيت الصلاة، أو اضبط مؤقت النوم',
      aiPlaceholder: 'مثال: شغل تلاوة هادئة للحصري، أو وقف بعد 20 دقيقة...',
      aiSend: 'إرسال',
      aiThinking: 'جاري البحث...',
      aiWelcome:
        'السلام عليكم! كيف أساعدك اليوم؟ يمكنك طلب تلاوة هادئة للنوم، قراء مصر، التفسير، مواقيت الصلاة، أو ضبط مؤقت النوم.',
      aiCloudBadge: 'AI سحابي',
      aiQuickPrompts: [
        'شغل تلاوة هادئة للنوم',
        'رشح لي قراء مصر الكبار',
        'الصلاة الجاية امتى؟',
        'وقف البث بعد 30 دقيقة',
      ],
      visitors: {
        visitorsButton: 'الزوار',
        modalTitle: 'إحصائيات الزوار الدائمة',
        modalSubtitle: 'عدد الزوار والزيارات المسجلة يومياً وشهرياً وسنوياً ومنذ إطلاق الموقع',
        today: 'اليوم',
        thisMonth: 'هذا الشهر',
        thisYear: 'هذا العام',
        forever: 'منذ البداية',
        uniqueVisitors: 'زائر فريد',
        totalVisits: 'زيارة',
        historyHeading: 'السجل التاريخي للزيارات',
        tabDaily: 'يومي',
        tabMonthly: 'شهري',
        tabYearly: 'سنوي',
        refresh: 'تحديث',
        timezoneNote: 'جميع التواريخ محسوبة بتوقيت القاهرة (Africa/Cairo) ومخزنة بشكل دائم.',
        notConfigured: 'قاعدة بيانات الزوار (Upstash Redis) غير مفعلة بعد على Vercel.',
        noHistoryYet: 'لا توجد سجلات زيارات بعد.',
        footerLiveCount: (today, forever) =>
          `الزوار اليوم: ${today} • الإجمالي منذ البداية: ${forever}`,
      },
    },
    pulse: {
      trendingHeading: 'الأكثر استماعاً',
      trendingToday: 'اليوم',
      trendingAllTime: 'الإجمالي',
      playsCount: (n) => `${n} تشغيل`,
      dataSaverLabel: 'توفير البيانات',
      dataSaverTooltip: 'عرض الإذاعات ذات الاستهلاك المنخفض للإنترنت (64 كيلوبت فأقل)',
      dataSaverBadge: 'موفّر',
      estimatedUsage: (mb) => `حوالي ${mb} ميجا/ساعة`,
      reportBroken: 'إبلاغ عن توقف البث',
      reportedAlready: 'تم الإبلاغ',
      reportSuccessToast: (name) => `تم تسجيل البلاغ عن «${name}» — شكراً لمساعدتك.`,
      reportAlreadyToast: (name) => `لقد أبلغت بالفعل عن «${name}» اليوم.`,
      reportedOfflineBadge: 'بلاغات توقف',
    },
    seek: {
      sliderLabel: 'شريط التقديم والتأخير',
      back: (s) => `تأخير ${s} ثانية`,
      forward: (s) => `تقديم ${s} ثانية`,
      recordedStatus: 'تسجيل',
      repeatOn: 'التكرار مفعّل',
      repeatOff: 'تكرار المقطع',
      repeatMenuTitle: 'عدد مرات التكرار',
      repeatOffOption: 'إيقاف التكرار',
      repeatInfiniteOption: 'تكرار مستمر (∞)',
      repeatTimes: (count) => `${count} مرات`,
      repeatCustomPlaceholder: 'عدد (2-99)',
      repeatApplyBtn: 'تطبيق',
      repeatFinishedToast: (count) => `اكتمل التكرار (${count}/${count})`,
    },
    companion: {
      adhkarButton: 'الأذكار',
      adhkarTitle: 'حصن المسلم — الأذكار والمسبحة اليومية',
      adhkarSubtitle: 'تُحفظ أذكارك وتسبيحك يومياً وتتجدد تلقائياً مع كل يوم جديد',
      tabMorning: 'أذكار الصباح',
      tabEvening: 'أذكار المساء',
      tabAfterPrayer: 'بعد الصلاة',
      tabSleep: 'أذكار النوم',
      tabTasbih: 'المسبحة الإلكترونية',
      sourceAttribution: 'المصدر: حصن المسلم من أذكار الكتاب والسنة — الصحيحين والسنن',
      completedProgress: (done, total) => `أنجزت ${done} من ${total}`,
      resetProgress: 'إعادة ضبط',
      tapToCount: 'اضغط للعدّ',
      doneLabel: 'تم بحمد الله',
      tasbihTarget: 'الهدف',
      tasbihUnlimited: 'مفتوح',
      tasbihTodayTotal: (n) => `إجمالي اليوم: ${n}`,
      tasbihTap: 'سبّح',
      drivingModeButton: 'وضع القيادة',
      drivingModeTitle: 'وضع القيادة والاستماع الليلي (OLED)',
      drivingExit: 'خروج',
      wakeLockActive: 'الشاشة مفعّلة بدون إطفاء',
      voiceStart: 'تحدث بالصوت',
      voiceStop: 'إيقاف الاستماع',
      voiceListening: 'تحدث الآن بالصوت...',
    },
    seasonal: {
      fridayReminder: 'جمعة مباركة — لا تنسَ سورة الكهف والإكثار من الصلاة على النبي ﷺ',
      ramadanBanner: 'رمضان كريم — تقبّل الله صيامكم وقيامكم',
      suhoorLabel: 'الفجر',
      iftarLabel: 'المغرب',
    },
    backup: {
      title: 'حفظ ومزامنة بياناتك',
      subtitle: 'صدّر المفضلة والمحطات وإحصائيات الاستماع كملف JSON أو استعدها على جهاز آخر',
      exportBtn: 'تصدير JSON',
      importBtn: 'استيراد JSON',
      exportSuccessToast: 'تم تنزيل ملف النسخة الاحتياطية بنجاح.',
      importSuccessToast: 'تمت استعادة ودمج المفضلة وإحصائياتك بنجاح.',
      importErrorToast: 'تعذر قراءة الملف — تأكد من اختيار نسخة احتياطية صالحة بصيغة JSON.',
    },
    reminders: {
      buttonLabel: 'التنبيهات',
      modalTitle: 'تذكيرات الاستماع للقرآن الكريم',
      modalSubtitle: 'رسائل تشجيعية يومية وإشعارات تعمل حتى عند إغلاق المتصفح',
      pushCardTitle: 'إشعارات الخلفية التلقائية (Web Push)',
      pushActiveDesc: 'مفعّلة — ستصلك تذكيرات لطيفة في الأوقات المختارة حتى عند إغلاق الصفحة.',
      pushOffDesc: 'فعّل الإشعارات لاستلام تذكير يومي بالقرآن الكريم وسورة الكهف يوم الجمعة.',
      pushBlockedDesc: 'الإشعارات محظورة حالياً من إعدادات المتصفح — يمكنك السماح بها من أيقونة القفل بجانب الرابط.',
      pushUnsupportedDesc: 'متصفحك لا يدعم إشعارات الخلفية هنا — يمكنك استخدام تذكير تقويم الهاتف أدناه.',
      iosInstallHint: 'على الآيفون (iOS): اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية» لتفعيل إشعارات الخلفية.',
      enablePushBtn: 'تفعيل الإشعارات',
      disablePushBtn: 'إيقاف الإشعارات',
      schedulesTitle: 'أوقات التذكير المختارة (بتوقيت القاهرة)',
      slotMorning: 'تذكير الصباح (7:00 ص)',
      slotEvening: 'تذكير المساء (5:00 م)',
      slotNight: 'تلاوة هادئة قبل النوم (10:00 م)',
      slotFriday: 'سورة الكهف يوم الجمعة (10:00 ص)',
      localGoalLabel: 'تذكير بالهدف اليومي داخل التطبيق',
      testBtn: 'إرسال إشعار تجريبي',
      testSentToast: 'تم إرسال إشعار التذكير التجريبي بنجاح.',
      testFailedToast: 'تعذر إرسال إشعار الخلفية — تأكد من السماح بالإشعارات أو استخدم ملف التقويم.',
      calendarTitle: 'تذكير يومي مضمون في تقويم الهاتف (.ics)',
      calendarSubtitle: 'أضف تذكيراً يومياً في تقويم الآيفون أو الأندرويد مع رابط تشغيل مباشر للإذاعة.',
      calendarTimeLabel: 'الساعة:',
      downloadIcsBtn: 'تنزيل تذكير التقويم',
      icsDownloadedToast: 'تم تنزيل ملف التذكير (.ics) — افتحه لإضافته لتقويمك.',
      statusActive: 'مفعّل في الخلفية',
      statusOff: 'غير مفعّل',
      statusBlocked: 'محظور من المتصفح',
      statusLocalOnly: 'تذكير محلي نشط',
    },
    competition: {
      buttonLabel: 'المنافسة',
      modalTitle: 'ميدان المتنافسين في القرآن والعلم',
      verseBanner: '﴿وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ﴾',
      subtitle: 'مسارات العلم الأربعة، حلقات الأهل والأصدقاء، وختمة السماع الـ 114',
      weeklyPointsLabel: 'نقاط الأسبوع',
      rankLabel: 'ترتيبك العام',
      unrankedLabel: 'ابدأ السماع',
      streakShort: (days) => `${days} يوم`,
      multiplierBakoor: 'بركة البكور ×1.5',
      multiplierFriday: 'نور الجمعة ×1.5',
      multiplierDouble: 'فجر الجمعة ×2.0',
      shareCardBtn: 'بطاقة التحدي',
      shareSuccessToast: 'تمت مشاركة بطاقة التحدي بنجاح.',
      shareDownloadToast: 'تم تنزيل بطاقة التحدي ونسخ رابط الدعوة للمشاركة.',
      tabs: {
        tracks: 'المسارات والأوسمة',
        leaderboard: 'الحلقات وفرسان الأسبوع',
        khatmah: 'ختمة السماع',
        quiz: 'اختبر فائدتي',
      },
      communityPulseTitle: 'نبض الأمة الحي في مجالس العلم اليوم',
      communityTodayMinutes: (mins, users) =>
        `اجتمع ${users.toLocaleString('ar-EG')} متنافس اليوم على ${mins.toLocaleString('ar-EG')} دقيقة علم وتلاوة`,
      communityWeekMinutes: (mins) =>
        `إجمالي الأسبوع: ${mins.toLocaleString('ar-EG')} دقيقة`,
      communityOfflineHint: 'تتحدّث الإحصائيات السحابية الجماعية تلقائيًا عند توفر الاتصال.',
      tracks: {
        quran: {
          title: 'القرآن الكريم والقراءات',
          desc: 'تلاوات حية والمصحف المسجّل بالقراءات العشر المتواترة.',
        },
        tafsir: {
          title: 'التفسير والتدبر وعلوم القرآن',
          desc: 'إذاعات التفسير وأسباب النزول ومعاني الآيات.',
        },
        hadith: {
          title: 'السُّنة النبوية والحديث الشريف',
          desc: 'صحيح البخاري، صحيح مسلم، سنن أبي داود، ورياض الصالحين.',
        },
        seerah_fiqh: {
          title: 'السيرة النبوية والفقه والرقائق',
          desc: 'السيرة العطرة، قصص الأنبياء، الفقه، والفتاوى والأذكار.',
        },
      },
      listenTrackBtn: 'استمع في هذا الباب',
      weeklyMinsLabel: (m) => `هذا الأسبوع: ${m} د`,
      allTimeMinsLabel: (m) => `الإجمالي: ${m} د`,
      crownBannerTitle: 'تاج «الجامع للعلوم» الأسبوعي (+200 نقطة)',
      crownBannerDesc: (done) =>
        `أكمل 15 دقيقة أسبوعيًا في كل مسار من المسارات الأربعة لنيل التاج (${done}/4 مكتملة)`,
      crownEarnedBadge: 'أُنجز بحمد الله!',
      badgesHeading: 'أوسمة الشرف والتنافس',
      badges: {
        bakoor: { title: 'فارس البكور', hint: '15 دقيقة سماع وقت الفجر والصباح هذا الأسبوع' },
        friday_kahf: { title: 'نور الجمعة', hint: 'سورة الكهف أو السيرة يوم الجمعة' },
        quran_lover: { title: 'رفيق القرآن', hint: '60 دقيقة في مسار القرآن' },
        mufassir: { title: 'أهل التدبر', hint: '30 دقيقة في مسار التفسير' },
        muhaddith: { title: 'طالب السنة', hint: '30 دقيقة في مسار الحديث' },
        faqih_seerah: { title: 'صاحب السيرة والفقه', hint: '30 دقيقة في السيرة والفقه' },
        jami_uloom: { title: 'الجامع للعلوم', hint: 'توازن 15 دقيقة في جميع الأبواب الأربعة أسبوعيًا' },
        streak_7: { title: 'المثابر 7 أيام', hint: '7 أيام متتالية من الاستماع' },
        khatmah_star: { title: 'نجم الختمة', hint: 'إتمام 10 سور أو ختمة كاملة' },
      },
      profileTitle: 'هوية المتنافس وضابط الإخلاص',
      nicknamePlaceholder: 'اكتب اسمك أو كنيتك في الحلقات...',
      saveProfileBtn: 'حفظ',
      savedProfileBtn: 'تم الحفظ',
      profileSavedToast: 'تم تحديث بياناتك في الميدان بنجاح.',
      hiddenModeLabel: 'وضع السريرة (متسابق خفي)',
      hiddenModeDesc: 'يُخفي اسمك ويُظهر تقدمك بلقب رمزي (طالب علم خفي) صونًا للإخلاص.',
      optInGlobalLabel: 'الظهور في لوحة فرسان الأسبوع العامة',
      halaqahTitle: 'حَلَقات التنافس الخاصة (العائلة والأصدقاء)',
      halaqahSubtitle: 'أنشئ حلقة خاصة وشارك كودها على واتساب لتشجيع بعضكم بلا أي حسابات.',
      createHalaqahPlaceholder: 'اسم الحلقة (مثل: صحبة الفجر)...',
      createHalaqahBtn: 'إنشاء حلقة',
      joinHalaqahPlaceholder: 'كود 6 أحرف',
      joinHalaqahBtn: 'انضمام',
      yourHalaqahsLabel: 'حلقاتك:',
      halaqahCodeLabel: 'كود الحلقة',
      copyInviteBtn: 'نسخ رابط الدعوة',
      copiedInviteBtn: 'تم النسخ',
      inviteCopiedToast: 'تم نسخ رابط دعوة الحلقة — أرسله الآن لمن تحب.',
      leaveHalaqahBtn: 'مغادرة',
      halaqahEmpty: 'أنشئ حلقة جديدة أو أدخل كود دعوة من صديق لتبدأ المنافسة.',
      globalKnightsTitle: 'فرسان الأسبوع (تتجدد كل جمعة)',
      globalKnightsSubtitle: 'تُحسب النقاط من الاستماع الفعلي، توازن العلوم، الختمة، وتثبيت الفائدة.',
      globalEmpty: 'استمع لدقيقتين متواصلتين ليظهر ترتيبك في لوحة الأسبوع.',
      youBadge: 'أنت',
      tracksBalancedChip: (done) => `${done}/4 مسارات`,
      khatmahTitle: 'ختمة السماع للمصحف الشريف (114 سورة)',
      khatmahProgress: (done) => `أتممت ${done} من 114 سورة في الختمة الحالية`,
      khatmahCompletedBadge: (count) => `عدد الختمات المكتملة: ${count}`,
      khatmahFilters: {
        all: 'كل السور',
        inProgress: 'قيد السماع',
        remaining: 'المتبقية',
        done: 'المكتملة',
      },
      khatmahMarkTooltip: 'تحديد كسورة مسموعة',
      khatmahUnmarkTooltip: 'إزالة التحديد',
      khatmahPlaySurah: 'استمع للسورة',
      khatmahOpenArenaBtn: 'ميدان المنافسة',
      surahRemainingBadge: (remaining, pct) => `متبقي ${remaining} (${pct}%)`,
      surahCompletedShort: 'مكتملة في الختمة',
      surahResumeToast: (surahName, fromTime, pct) =>
        `استئناف سورة ${surahName} من ${fromTime} (اكتمل ${pct}%)`,
      surahCompletedToast: (surahName) =>
        `تقبّل الله! اكتمل سماع سورة ${surahName} بالكامل وسُجّلت في ختمتك (+15 نقطة).`,
      surahPartialEndToast: (surahName, pct) =>
        `سمعت ${pct}% من سورة ${surahName} حتى الآن — أتمّ ما تبقى لتُسجّل في ختمتك.`,
      quizTitle: 'تثبيت العلم — سؤال سريع مما سمعت',
      quizSubtitle: 'أجب عن 3 أسئلة موثوقة في الباب الذي تختاره واكسب +20 نقطة عن كل إجابة صحيحة يوميًا.',
      quizStartBtn: 'ابدأ الاختبار الآن',
      quizLoading: 'جاري تجهيز أسئلة موثوقة بالذكاء الاصطناعي...',
      quizQuestionCounter: (current, total) => `السؤال ${current} من ${total}`,
      quizNextBtn: 'السؤال التالي',
      quizFinishBtn: 'عرض النتيجة',
      quizRetryBtn: 'اختبار آخر',
      quizResultTitle: (score, total) => `أصبت ${score} من ${total} بحمد الله!`,
      quizPointsEarned: (pts) => `تمت إضافة +${pts} نقطة إلى رصيدك الأسبوعي.`,
      quizPracticeNote: 'تم استلام مكافأة اختبار اليوم بالفعل — هذا الاختبار للمراجعة والتثبيت.',
      idlePromptText: 'هل ما زلت تستمع معنا بتركيز؟ اضغط للتأكيد واستمرار احتساب نقاط التنافس:',
      idlePromptConfirm: 'نعم، مستمر في السماع',
      welcomeCardCta: 'ادخل الميدان الآن',
      welcomeSurahsChip: (done) => `${done}/114 سورة`,
      welcomePointsChip: (pts) => `${pts} نقطة`,
    },
    admin: {
      loginTitle: 'لوحة إدارة الإذاعات',
      loginSubtitle: 'أدخل كلمة مرور المدير لتعديل القنوات والترتيب لجميع الزوار.',
      passwordLabel: 'كلمة مرور المدير',
      passwordPlaceholder: 'أدخل كلمة المرور...',
      loginButton: 'دخول',
      loggingIn: 'جاري التحقق...',
      logoutButton: 'تسجيل الخروج',
      invalidPasswordError: 'كلمة المرور غير صحيحة.',
      rateLimitedError: 'محاولات كثيرة خاطئة — انتظر 15 دقيقة ثم حاول مجددًا.',
      notConfiguredNotice:
        'تنبيه الإعداد: أضف متغير البيئة ADMIN_PASSWORD (وكلمة مرور Redis) في إعدادات Vercel ثم أعد النشر.',
      networkError: 'تعذر الاتصال بالخادم — تحقق من الإنترنت وحاول مرة أخرى.',
      sessionExpiredError: 'انتهت جلسة المدير — سجّل الدخول مجددًا ثم احفظ.',
      panelTitle: 'مركز إدارة الإذاعات الشامل',
      panelSubtitle: 'أضف أو عدّل أو احذف أو أعد ترتيب الإذاعات — تنعكس التغييرات فورًا لجميع المستخدمين.',
      lastPublished: 'آخر نشر',
      neverPublished: 'لم يُنشر تعديل بعد',
      unsavedBanner: 'لديك تعديلات غير منشورة — اضغط «حفظ ونشر» لتطبيقها لجميع الزوار.',
      savePublishBtn: 'حفظ ونشر للجميع',
      savingBtn: 'جاري النشر...',
      discardBtn: 'تراجع عن المسودة',
      undoPublishBtn: 'استرجاع آخر نسخة',
      exportBtn: 'تصدير JSON',
      importBtn: 'استيراد JSON',
      publishedToast: 'تم نشر التعديلات بنجاح وستظهر لجميع الزوار فورًا.',
      restoredPreviousToast: 'تم استرجاع آخر نسخة منشورة بنجاح.',
      importedDraftToast: 'تم استيراد المسودة — اضغط «حفظ ونشر للجميع» لاعتمادها.',
      invalidImportToast: 'ملف الإعدادات غير صالح.',
      statsActive: 'نشطة',
      statsPinned: 'مثبتة',
      statsAdded: 'مضافة',
      statsEdited: 'معدّلة',
      statsHidden: 'مخفية',
      statsBroken: 'بلاغات عطل',
      tabs: {
        manage: 'إدارة الإذاعات',
        add: 'إضافة إذاعة',
        reorder: 'ترتيب وتثبيت',
        broken: 'بلاغات الأعطال',
        hidden: 'المخفية',
      },
      searchPlaceholder: 'ابحث بالاسم العربي أو الإنجليزي أو الرابط...',
      allCategories: 'كل التصنيفات',
      sourceFilters: {
        all: 'الكل',
        added: 'المضافة عبر المدير',
        edited: 'المعدّلة',
        pinned: 'المثبتة في المقدمة',
      },
      badgeAdded: 'مضافة',
      badgeEdited: 'معدّلة',
      badgePinned: 'مثبتة',
      testPlay: 'تشغيل تجريبي',
      pinBtn: 'تثبيت في المقدمة',
      unpinBtn: 'إلغاء التثبيت',
      editBtn: 'تعديل',
      hideBtn: 'إخفاء للجميع',
      deleteBtn: 'حذف نهائي',
      restoreBtn: 'استعادة',
      restoreAllBtn: 'استعادة الكل',
      loadMoreBtn: (remaining) => `عرض المزيد (${remaining} متبقي)`,
      noMatches: 'لا توجد إذاعات مطابقة للبحث.',
      editTitle: 'تعديل بيانات الإذاعة',
      saveStationEdit: 'حفظ في المسودة',
      cancelEdit: 'إلغاء',
      addTitle: 'إضافة إذاعة أو قناة جديدة للجميع',
      addSubtitle:
        'يدعم روابط البث المباشر (MP3/AAC) و HLS (.m3u8) و SoundCloud و Dailymotion.',
      nameArLabel: 'الاسم بالعربية',
      nameEnLabel: 'الاسم بالإنجليزية',
      descArLabel: 'الوصف بالعربية',
      descEnLabel: 'الوصف بالإنجليزية',
      streamUrlLabel: 'رابط البث أو القناة',
      detectedTypeLabel: 'النوع المكتشف',
      categoryLabel: 'التصنيف',
      logoUrlLabel: 'رابط الشعار (اختياري)',
      bitrateLabel: 'الجودة kbps (اختياري)',
      pinOnAddLabel: 'تثبيت الإذاعة في بداية القائمة فورًا',
      addSubmitBtn: 'إضافة إلى المسودة',
      addedStationToast: 'تمت إضافة الإذاعة إلى المسودة — اضغط «حفظ ونشر للجميع» لتفعيلها.',
      reorderHint:
        'اسحب البطاقات لتغيير الترتيب أو استخدم أزرار التحريك للأعلى والأسفل على الموبايل. تظهر الإذاعات المثبتة بهذا الترتيب تمامًا في أعلى القائمة.',
      pinTop10StarterBtn: 'استيراد أول 10 إذاعات حالية للترتيب',
      addStationToPinPlaceholder: 'ابحث لإضافة إذاعة إلى قائمة الترتيب...',
      moveTop: 'للمقدمة',
      moveUp: 'أعلى',
      moveDown: 'أسفل',
      noPinnedEmpty: 'لا توجد إذاعات مثبتة حاليًا. ثبّت إذاعات من تبويب «إدارة الإذاعات» أو ابدأ بأول 10 إذاعات.',
      noBrokenEmpty: 'لا توجد بلاغات أعطال مفتوحة حاليًا بحمد الله.',
      noHiddenEmpty: 'لا توجد إذاعات مخفية حاليًا.',
    },
    offline: {
      buttonLabel: 'المحفوظات',
      modalTitle: 'مكتبة الاستماع بدون إنترنت',
      modalSubtitle:
        'تُحفظ السور والمقاطع على جهازك لتعمل فورًا في أي وقت حتى في وضع الطيران دون استهلاك باقة.',
      offlineBanner: 'أنت غير متصل بالإنترنت الآن — يمكنك تشغيل جميع المحفوظات بالأسفل.',
      onlineStatus: 'متصل بالإنترنت',
      offlineStatus: 'بدون إنترنت',
      saveOffline: 'حفظ بدون إنترنت',
      savedOffline: 'محفوظ بدون إنترنت',
      downloadingPct: (pct) => `جاري الحفظ ${pct}%`,
      cancelDownload: 'إلغاء التنزيل',
      removeOffline: 'حذف من المحفوظات',
      clearAll: 'مسح الكل',
      confirmClearAll: 'تأكيد مسح كل المحفوظات؟',
      storageUsed: (size) => `المساحة المستخدمة: ${size}`,
      savedCount: (count) => `${count} مقطع محفوظ`,
      filterSaved: 'المحفوظة',
      emptyTitle: 'لا توجد تلاوات محفوظة بعد',
      emptySubtitle:
        'اضغط أيقونة التنزيل بجانب أي سورة أو تسجيل صوتي لحفظه على جهازك والاستماع إليه بدون إنترنت مثل يوتيوب.',
      searchPlaceholder: 'ابحث في المحفوظات...',
      savedToast: (name) => `تم حفظ «${name}» للاستماع بدون إنترنت.`,
      removedToast: (name) => `تم حذف «${name}» من محفوظات الجهاز.`,
      failedToast: 'تعذر حفظ هذا المقطع — تحقق من الإنترنت وحاول مجددًا.',
      quotaToast: 'مساحة التخزين على المتصفح ممتلئة — احذف بعض المقاطع المحفوظة أولًا.',
      clearedToast: 'تم مسح جميع المحفوظات من الجهاز.',
    },
  },
  en: {
    appName: 'Quran & Islamic Radio',
    appSubtitle: 'Live Holy Quran Radio Cairo & global Quran and Islamic broadcasts',
    searchPlaceholder: 'Search reciters or Quran stations...',
    clearSearch: 'Clear search',
    addStation: 'Add Station',
    languageSwitch: 'عربي',
    toggleThemeDark: 'Dark mode',
    toggleThemeLight: 'Light mode',
    shortcutsTitle: 'Keyboard Shortcuts',
    shortcutsButton: 'Shortcuts',
    categories: {
      all: 'All',
      favorites: 'Favorites',
      quran: 'Quran',
      tafsir: 'Tafsir',
      adhkar: 'Adhkar & Seerah',
      islamic: 'Islamic',
      translations: 'Translations',
      custom: 'Custom',
    },
    status: {
      idle: 'Ready',
      loading: 'Connecting...',
      playing: 'LIVE',
      paused: 'Paused',
      ad: 'Source Pre-roll Ad',
      error: 'Stream Error',
    },
    streamTypes: {
      audio: 'In-App Live',
      hls: 'HLS',
      dailymotion: 'Dailymotion',
      soundcloud: 'SoundCloud',
      'maspero-portal': 'Maspero Portal',
    },
    play: 'Play',
    pause: 'Pause',
    previous: 'Previous station',
    next: 'Next station',
    mute: 'Mute',
    unmute: 'Unmute',
    volume: 'Volume',
    favoriteAdd: 'Add to favorites',
    favoriteRemove: 'Remove from favorites',
    shareStation: 'Share station',
    shareCopiedToast: (name) => `Link copied for "${name}" — ready to share.`,
    openOnMaspero: 'Source on Maspero',
    listenOnMasperoCta: 'Listen on Maspero.eg',
    openMiniWindow: 'Open Mini Window',
    closeMiniWindow: 'Close Mini Window',
    miniWindowOpenBadge: 'Mini Window Open',
    openInNewTab: 'Open in New Tab',
    popupBlockedNotice:
      'Popup was blocked by your browser — allow popups or open in a new tab.',
    openPip: 'Pop-out PiP',
    closePip: 'Close PiP',
    pipActiveHint: 'Player is popped out in PiP',
    masperoPortalStatus: 'Via Maspero Portal',
    masperoPortalNoticeTitle: 'Plays on Maspero Official Portal',
    masperoPortalNoticeBody:
      'Maspero’s Dailymotion stream restricts third-party embedding (DM016) to maspero.eg.',
    addCustomLinkHint: 'Or add custom stream URL',
    deleteCustom: 'Delete station',
    liveMonitor: 'Live Stream Monitor',
    expandMonitor: 'Expand',
    compactMonitor: 'Compact',
    monitorIdleHint: 'Press Play to start the live radio broadcast',
    monitorFallbackHint: 'Embed player loaded — use controls inside frame',
    audioWaveformLabel: 'Direct Audio Stream',
    sleepTimer: 'Sleep Timer',
    sleepOff: 'Off',
    sleepMinutes: (m) => `${m} min`,
    sleepRemaining: (formatted) => `Stops in ${formatted}`,
    sleepExpiredToast: 'Sleep timer finished — playback paused.',
    dismiss: 'Dismiss',
    backPressAgainToExit: 'Press Back again to exit the app',
    recentlyPlayed: 'Recently Played',
    recordedQuranHeading: 'Recorded Quran Recitations',
    recordedQuranSubtitle: 'Browse Reciter First or Surah First, choose an edition when multiple exist, and tap any Surah card to play.',
    recordedQuranSource: 'Reciter catalog: SurahQuran.com',
    recordedQuranRecitationLabel: 'Recitation / Style',
    recordedQuranReciterLabel: 'Reciter',
    recordedQuranSurahLabel: 'Surah',
    recordedQuranPlaySelected: 'Play Selected Recitation',
    recordedQuranLoading: 'Loading reciters...',
    recordedQuranCatalogFallback: 'Could not load the full catalog; Mishary Alafasy is still available.',
    recordedQuranCount: (n) => `${n} reciters`,
    recordedQuranOrderLabel: 'Selection Order',
    recordedQuranOrderReciterFirst: 'Reciter First',
    recordedQuranOrderSurahFirst: 'Surah First',
    recordedQuranSearchReciterPlaceholder: 'Search reciter name...',
    recordedQuranSearchSurahPlaceholder: 'Search surah by name or number...',
    recordedQuranAutoRecitationNote: 'Single recitation available (selected by default)',
    recordedQuranPickRecitationHint: (n) => `${n} recitations available — choose one:`,
    recordedQuranQuickRecitersLabel: 'Featured Reciters',
    recordedQuranSurahPrefix: 'Surah',
    recordedQuranSurahsCount: (n) => `${n} Surahs`,
    recordedQuranSelectedSurahTitle: 'Selected Surah',
    recordedQuranNoSurahMatch: 'No surah matched your search.',
    recordedQuranNoReciterMatch: 'No matching reciter found for this surah.',
    welcome: {
      greeting: 'As-salamu alaykum',
      title: 'Welcome to Quran & Islamic Radio',
      subtitle:
        'Choose your experience calmly: tune in to 24/7 live broadcasts, or explore recorded Surahs by your favorite reciter and narration.',
      radioCardBadge: '24/7 Live Streams',
      radioCardTitle: 'Live Radio Stations',
      radioCardDesc:
        'Holy Quran Radio Cairo, Haramain, and hundreds of live Quran, Tafsir, and Adhkar stations with Adhan auto-pause & data saver.',
      radioCardStats: (n) => `${n}+ Live Stations`,
      radioCardCta: 'Open Radio Stations',
      recordedCardBadge: 'All 114 Surahs',
      recordedCardTitle: 'Recorded Quran Recitations',
      recordedCardDesc:
        'Beautiful Surah cards with Reciter-first or Surah-first browsing, reading selection, and an interactive seek bar.',
      recordedCardStats: 'Flexible Order • Seek Control',
      recordedCardCta: 'Browse Recorded Surahs',
      navHome: 'Home',
      navRadio: 'Live Radio',
      navRecorded: 'Recorded Quran',
    },
    allStationsHeading: 'Radio Stations',
    stationsCount: (n) => `${n} stations`,
    loadingDirectory: 'Loading Quran & Islamic stations from web...',
    refreshDirectory: 'Refresh Directory',
    directoryLoadedHint: (n) => `${n} web Quran & Islamic stations loaded`,
    directoryErrorHint: 'Could not refresh web directory — showing local stations.',
    showingOf: (shown, total) => `Showing ${shown} of ${total}`,
    loadMore: (nextCount) => `Load More (+${nextCount})`,
    showAllStations: 'Show All',
    emptyTitle: 'No matching stations',
    emptySubtitle: 'Try clearing your search query or selecting another category.',
    resetFilters: 'Show all stations',
    onAir: 'ON AIR',
    modalAddTitle: 'Add Custom Radio Station',
    modalAddSubtitle:
      'Paste a direct audio stream (MP3 / AAC / HLS .m3u8), SoundCloud, or Dailymotion URL.',
    fieldStationName: 'Station Name',
    fieldStationNamePlaceholder: 'e.g. Classic Jazz FM',
    fieldStreamUrl: 'Stream URL',
    fieldStreamUrlPlaceholder: 'https://example.com/stream.m3u8 or .mp3',
    fieldCategory: 'Category',
    fieldLogoUrl: 'Logo URL (optional)',
    fieldLogoUrlPlaceholder: 'https://example.com/logo.png',
    detectedFormat: 'Detected stream format',
    saveAndPlay: 'Save & Play',
    cancel: 'Cancel',
    close: 'Close',
    errors: {
      nameRequired: 'Please enter a station name.',
      urlRequired: 'Please enter a stream URL.',
      invalidUrl: 'Please enter a valid http:// or https:// URL.',
      playbackFailed: 'Unable to play this stream right now.',
    },
    shortcutsList: [
      { keys: ['Space'], label: 'Play / Pause' },
      { keys: ['M'], label: 'Mute / Unmute' },
      { keys: ['N', '→'], label: 'Next station' },
      { keys: ['P', '←'], label: 'Previous station' },
      { keys: ['↑', '↓'], label: 'Volume up / down' },
      { keys: ['/'], label: 'Focus search input' },
      { keys: ['F'], label: 'Toggle favorite on current station' },
      { keys: ['?'], label: 'Toggle this shortcuts dialog' },
    ],
    footerNote: 'Live Holy Quran Radio Cairo & global Quran and Islamic radio directory',
    smart: {
      installApp: 'Install App',
      aiAssistant: 'Smart AI',
      listeningStats: 'My Stats',
      prayers: {
        Fajr: 'Fajr',
        Dhuhr: 'Dhuhr',
        Asr: 'Asr',
        Maghrib: 'Maghrib',
        Isha: 'Isha',
      },
      nextPrayerLabel: 'Next Prayer',
      autoPauseAdhan: 'Auto-pause at Adhan',
      adhanPausedToast: (prayer) => `Time for ${prayer} Adhan — playback paused automatically.`,
      autoFailoverLabel: 'Auto-failover',
      failoverToast: (fromName, toName) =>
        `"${fromName}" timed out — switched automatically to "${toName}".`,
      periodSuggestions: {
        morningTitle: 'Morning Adhkar & Dawn Recitation',
        eveningTitle: 'Evening Adhkar & Tafsir',
        nightTitle: 'Calm Night Recitation',
        fridayTitle: 'Friday Recitation & Egyptian Legends',
        playSuggestion: 'Play Suggestion',
      },
      moods: {
        calm: 'Calm & Sleep',
        egyptian: 'Egyptian Legends',
        haramain: 'Haramain',
        memorization: 'Memorization',
        mujawwad: 'Mujawwad',
        tafsir: 'Tafsir & Adhkar',
      },
      surpriseMe: 'Surprise Me',
      clearMood: 'Clear',
      statsTitle: 'Daily Listening Goal & Habit Tracker',
      todayProgress: (mins, goal) => `${mins} / ${goal} min today`,
      dailyGoalLabel: 'Daily Goal',
      streakLabel: (days) => `${days}-day streak`,
      totalListenedLabel: (mins) => `Total listened: ${mins} min`,
      topRecitersLabel: 'Most Listened Stations',
      noStatsYet: 'Start listening to track your daily Quran habit and favorite reciters.',
      aiTitle: 'Smart Quran Radio Assistant',
      aiSubtitle: 'Ask for any reciter, mood, prayer time, or set a sleep timer',
      aiPlaceholder: 'e.g. Play calm Hussary recitation, or stop in 20 minutes...',
      aiSend: 'Send',
      aiThinking: 'Thinking...',
      aiWelcome:
        'As-salamu alaykum! Ask me to play calm sleep recitations, Egyptian legends, Tafsir, check prayer times, or set a sleep timer.',
      aiCloudBadge: 'Cloud AI',
      aiQuickPrompts: [
        'Play calm recitation for sleep',
        'Recommend Egyptian Quran legends',
        'When is the next prayer?',
        'Stop playback in 30 minutes',
      ],
      visitors: {
        visitorsButton: 'Visitors',
        modalTitle: 'Forever Visitor Analytics',
        modalSubtitle: 'Persistent daily, monthly, yearly, and all-time visitor counts',
        today: 'Today',
        thisMonth: 'This Month',
        thisYear: 'This Year',
        forever: 'Forever',
        uniqueVisitors: 'unique',
        totalVisits: 'visits',
        historyHeading: 'Visit History',
        tabDaily: 'Daily',
        tabMonthly: 'Monthly',
        tabYearly: 'Yearly',
        refresh: 'Refresh',
        timezoneNote: 'Dates tracked in Cairo time (Africa/Cairo) and stored persistently forever.',
        notConfigured: 'Visitor database (Upstash Redis) is pending Marketplace connection on Vercel.',
        noHistoryYet: 'No recorded visits yet.',
        footerLiveCount: (today, forever) =>
          `Visitors today: ${today} • All-time: ${forever}`,
      },
    },
    pulse: {
      trendingHeading: 'Most Played',
      trendingToday: 'Today',
      trendingAllTime: 'All-Time',
      playsCount: (n) => `${n} plays`,
      dataSaverLabel: 'Data Saver',
      dataSaverTooltip: 'Show low-data stations (64 kbps or less)',
      dataSaverBadge: 'Saver',
      estimatedUsage: (mb) => `~${mb} MB/hr`,
      reportBroken: 'Report offline',
      reportedAlready: 'Reported',
      reportSuccessToast: (name) => `Reported "${name}" as offline — thank you.`,
      reportAlreadyToast: (name) => `You already reported "${name}" today.`,
      reportedOfflineBadge: 'Reported offline',
    },
    seek: {
      sliderLabel: 'Seek bar',
      back: (s) => `Back ${s} seconds`,
      forward: (s) => `Forward ${s} seconds`,
      recordedStatus: 'Recording',
      repeatOn: 'Repeat On',
      repeatOff: 'Repeat',
      repeatMenuTitle: 'Repeat Count',
      repeatOffOption: 'Off',
      repeatInfiniteOption: 'Loop Forever (∞)',
      repeatTimes: (count) => `${count}×`,
      repeatCustomPlaceholder: 'Custom (2-99)',
      repeatApplyBtn: 'Set',
      repeatFinishedToast: (count) => `Completed ${count} repeats`,
    },
    companion: {
      adhkarButton: 'Adhkar',
      adhkarTitle: 'Daily Adhkar & Digital Tasbih',
      adhkarSubtitle: 'Your daily progress saves locally and resets cleanly each day',
      tabMorning: 'Morning',
      tabEvening: 'Evening',
      tabAfterPrayer: 'After Prayer',
      tabSleep: 'Before Sleep',
      tabTasbih: 'Tasbih',
      sourceAttribution: 'Source: Hisn al-Muslim (Bukhari, Muslim & authentic Sunan)',
      completedProgress: (done, total) => `${done} of ${total} completed`,
      resetProgress: 'Reset',
      tapToCount: 'Tap to count',
      doneLabel: 'Completed',
      tasbihTarget: 'Target',
      tasbihUnlimited: 'Open',
      tasbihTodayTotal: (n) => `Today total: ${n}`,
      tasbihTap: 'Tap',
      drivingModeButton: 'Drive / OLED',
      drivingModeTitle: 'OLED Driving & Bedside Mode',
      drivingExit: 'Exit',
      wakeLockActive: 'Screen awake lock active',
      voiceStart: 'Voice input',
      voiceStop: 'Stop listening',
      voiceListening: 'Listening... speak now',
    },
    seasonal: {
      fridayReminder: 'Jumu’ah Mubarak — Remember Surah Al-Kahf & Salawat ﷺ',
      ramadanBanner: 'Ramadan Kareem',
      suhoorLabel: 'Fajr',
      iftarLabel: 'Iftar',
    },
    backup: {
      title: 'Backup & Device Sync',
      subtitle: 'Export favorites, custom stations, and stats as JSON or import on another device',
      exportBtn: 'Export JSON',
      importBtn: 'Import JSON',
      exportSuccessToast: 'Backup file downloaded cleanly.',
      importSuccessToast: 'Favorites and listening stats restored cleanly.',
      importErrorToast: 'Could not import file — please select a valid JSON backup.',
    },
    reminders: {
      buttonLabel: 'Reminders',
      modalTitle: 'Quran Listening Reminders',
      modalSubtitle: 'Gentle daily nudges and background notifications even when closed',
      pushCardTitle: 'Background Push Notifications',
      pushActiveDesc: 'Active — you will receive encouraging reminders even when the browser is closed.',
      pushOffDesc: 'Enable notifications for daily Quran nudges and Friday Surah Al-Kahf reminders.',
      pushBlockedDesc: 'Notifications are blocked in your browser settings — allow them from the address bar lock icon.',
      pushUnsupportedDesc: 'This browser context does not support Web Push — use the Phone Calendar option below.',
      iosInstallHint: 'On iPhone (iOS): tap Share -> "Add to Home Screen" first to enable background push.',
      enablePushBtn: 'Enable Reminders',
      disablePushBtn: 'Turn Off',
      schedulesTitle: 'Preferred Reminder Times (Cairo Time)',
      slotMorning: 'Morning Quran (7:00 AM)',
      slotEvening: 'Evening Adhkar & Quran (5:00 PM)',
      slotNight: 'Calm Night Recitation (10:00 PM)',
      slotFriday: 'Friday Surah Al-Kahf (10:00 AM)',
      localGoalLabel: 'In-app daily goal encouragement',
      testBtn: 'Send Test Notification',
      testSentToast: 'Test reminder notification sent.',
      testFailedToast: 'Could not deliver push — check notification permission or use Calendar (.ics).',
      calendarTitle: 'Guaranteed Daily Phone Calendar (.ics)',
      calendarSubtitle: 'Add a recurring daily alarm to Apple or Google Calendar with a direct listen link.',
      calendarTimeLabel: 'Time:',
      downloadIcsBtn: 'Download .ics Reminder',
      icsDownloadedToast: 'Calendar reminder (.ics) downloaded — open it to add to your calendar.',
      statusActive: 'Background Active',
      statusOff: 'Off',
      statusBlocked: 'Blocked',
      statusLocalOnly: 'Local Active',
    },
    competition: {
      buttonLabel: 'Compete',
      modalTitle: 'Quran & Knowledge Competition Arena',
      verseBanner: '“So for this let the competitors compete” (83:26)',
      subtitle: '4 Islamic Knowledge Tracks, Private Family Halaqahs & 114-Surah Khatmah',
      weeklyPointsLabel: 'Weekly Points',
      rankLabel: 'Global Rank',
      unrankedLabel: 'Start Listening',
      streakShort: (days) => `${days}d`,
      multiplierBakoor: 'Fajr Blessing ×1.5',
      multiplierFriday: 'Friday Boost ×1.5',
      multiplierDouble: 'Friday Fajr ×2.0',
      shareCardBtn: 'Challenge Card',
      shareSuccessToast: 'Challenge card shared cleanly.',
      shareDownloadToast: 'Challenge card downloaded & invite text copied.',
      tabs: {
        tracks: 'Tracks & Badges',
        leaderboard: 'Halaqahs & Weekly Knights',
        khatmah: 'Khatmah (114)',
        quiz: 'Daily Quiz',
      },
      communityPulseTitle: 'Live Global Community Pulse Today',
      communityTodayMinutes: (mins, users) =>
        `${users.toLocaleString('en-US')} listeners gathered today for ${mins.toLocaleString('en-US')} minutes of Quran & knowledge`,
      communityWeekMinutes: (mins) =>
        `This week's collective total: ${mins.toLocaleString('en-US')} min`,
      communityOfflineHint: 'Live global pulse syncs automatically when connected.',
      tracks: {
        quran: {
          title: 'Holy Quran & Qira’at',
          desc: 'Live Quran broadcasts & the full recorded Mushaf across all 10 Qira’at.',
        },
        tafsir: {
          title: 'Tafsir & Quran Reflection',
          desc: 'Scholarly Quran exegesis, revelation context, and deeper meanings.',
        },
        hadith: {
          title: 'Prophetic Hadith & Sunnah',
          desc: 'Sahih Al-Bukhari, Sahih Muslim, Sunan Abi Dawud & Riyad as-Salihin.',
        },
        seerah_fiqh: {
          title: 'Seerah, Fiqh & Tazkiyah',
          desc: 'Prophetic biography, Prophets’ stories, Fiqh rulings, and daily Adhkar.',
        },
      },
      listenTrackBtn: 'Listen in This Track',
      weeklyMinsLabel: (m) => `Week: ${m}m`,
      allTimeMinsLabel: (m) => `Total: ${m}m`,
      crownBannerTitle: 'Scholar’s Balance Crown (+200 Bonus Pts)',
      crownBannerDesc: (done) =>
        `Listen 15+ minutes in each of the 4 tracks this week to earn the crown (${done}/4 completed)`,
      crownEarnedBadge: 'Crown Earned!',
      badgesHeading: 'Honor & Consistency Badges',
      badges: {
        bakoor: { title: 'Early Dawn Knight', hint: '15+ min during Fajr morning this week' },
        friday_kahf: { title: 'Friday Light', hint: 'Surah Al-Kahf or Seerah on Friday' },
        quran_lover: { title: 'Quran Companion', hint: '60+ min in the Quran track' },
        mufassir: { title: 'Student of Tafsir', hint: '30+ min in the Tafsir track' },
        muhaddith: { title: 'Seeker of Sunnah', hint: '30+ min in the Hadith track' },
        faqih_seerah: { title: 'Seerah & Fiqh', hint: '30+ min in Seerah & Fiqh' },
        jami_uloom: { title: 'Balanced Scholar', hint: '15+ min across all 4 tracks in one week' },
        streak_7: { title: '7-Day Steadfast', hint: '7 consecutive days of listening' },
        khatmah_star: { title: 'Khatmah Star', hint: 'Complete 10 Surahs or 1 full Khatmah' },
      },
      profileTitle: 'Competitor Identity & Sincerity',
      nicknamePlaceholder: 'Display name or kunyah in Halaqahs...',
      saveProfileBtn: 'Save',
      savedProfileBtn: 'Saved',
      profileSavedToast: 'Arena profile saved cleanly.',
      hiddenModeLabel: 'Sincerity Mode (Hidden Competitor)',
      hiddenModeDesc: 'Masks your name publicly under a numbered seeker alias to guard sincerity.',
      optInGlobalLabel: 'Appear on the Global Weekly Knights board',
      halaqahTitle: 'Private Competition Halaqahs (Family & Friends)',
      halaqahSubtitle: 'Create a private group and share the WhatsApp invite link—no signup needed.',
      createHalaqahPlaceholder: 'Halaqah name (e.g. Fajr Companions)...',
      createHalaqahBtn: 'Create Room',
      joinHalaqahPlaceholder: '6-char code',
      joinHalaqahBtn: 'Join',
      yourHalaqahsLabel: 'Your Halaqahs:',
      halaqahCodeLabel: 'Code',
      copyInviteBtn: 'Copy Invite Link',
      copiedInviteBtn: 'Copied',
      inviteCopiedToast: 'Halaqah invite link copied—share it with friends!',
      leaveHalaqahBtn: 'Leave',
      halaqahEmpty: 'Create a private Halaqah or enter a 6-character invite code to compete with friends.',
      globalKnightsTitle: 'Weekly Knights (Resets Every Friday)',
      globalKnightsSubtitle: 'Points come from real listening, balanced knowledge tracks, Khatmah & daily quizzes.',
      globalEmpty: 'Listen for 2+ minutes to appear on this week’s board.',
      youBadge: 'You',
      tracksBalancedChip: (done) => `${done}/4 tracks`,
      khatmahTitle: '114-Surah Listening Khatmah Tracker',
      khatmahProgress: (done) => `Completed ${done} of 114 Surahs in current Khatmah`,
      khatmahCompletedBadge: (count) => `Completed Khatmahs: ${count}`,
      khatmahFilters: {
        all: 'All Surahs',
        inProgress: 'In Progress',
        remaining: 'Remaining',
        done: 'Completed',
      },
      khatmahMarkTooltip: 'Mark Surah as completed',
      khatmahUnmarkTooltip: 'Unmark Surah',
      khatmahPlaySurah: 'Listen to Surah',
      khatmahOpenArenaBtn: 'Arena',
      surahRemainingBadge: (remaining, pct) => `${remaining} left (${pct}%)`,
      surahCompletedShort: 'Completed',
      surahResumeToast: (surahName, fromTime, pct) =>
        `Resuming Surah ${surahName} from ${fromTime} (${pct}% done)`,
      surahCompletedToast: (surahName) =>
        `Completed listening to Surah ${surahName} — added to your Khatmah (+15 pts)!`,
      surahPartialEndToast: (surahName, pct) =>
        `Listened to ${pct}% of Surah ${surahName} so far — finish the remaining part to complete it.`,
      quizTitle: 'Knowledge Anchor — Quick Review Quiz',
      quizSubtitle: 'Answer 3 authentic questions in your chosen track to earn +20 pts per correct answer daily.',
      quizStartBtn: 'Start Quiz Now',
      quizLoading: 'Preparing authentic questions...',
      quizQuestionCounter: (current, total) => `Question ${current} of ${total}`,
      quizNextBtn: 'Next Question',
      quizFinishBtn: 'See Result',
      quizRetryBtn: 'Practice Another',
      quizResultTitle: (score, total) => `You answered ${score} of ${total} correctly!`,
      quizPointsEarned: (pts) => `Added +${pts} bonus pts to your weekly score.`,
      quizPracticeNote: 'Daily quiz reward already claimed today—great job practicing!',
      idlePromptText: 'Still listening attentively? Tap to confirm and keep earning arena points:',
      idlePromptConfirm: 'Yes, Still Listening',
      welcomeCardCta: 'Enter Arena',
      welcomeSurahsChip: (done) => `${done}/114 Surahs`,
      welcomePointsChip: (pts) => `${pts} pts`,
    },
    admin: {
      loginTitle: 'Station Manager Access',
      loginSubtitle: 'Enter the manager password to add, edit, hide, or rearrange stations globally.',
      passwordLabel: 'Manager Password',
      passwordPlaceholder: 'Enter password...',
      loginButton: 'Sign In',
      loggingIn: 'Verifying...',
      logoutButton: 'Sign Out',
      invalidPasswordError: 'Incorrect password.',
      rateLimitedError: 'Too many failed attempts — please wait 15 minutes and try again.',
      notConfiguredNotice:
        'Setup required: set ADMIN_PASSWORD (and Redis env vars) in Vercel Project Environment Variables, then redeploy.',
      networkError: 'Network error — please check your connection and try again.',
      sessionExpiredError: 'Manager session expired — please sign in again to publish.',
      panelTitle: 'Global Station Manager',
      panelSubtitle: 'Add, edit, delete, or reorder stations — published changes go live for every visitor.',
      lastPublished: 'Last published',
      neverPublished: 'Not published yet',
      unsavedBanner: 'You have unpublished draft changes — click "Save & Publish" to apply them for all visitors.',
      savePublishBtn: 'Save & Publish',
      savingBtn: 'Publishing...',
      discardBtn: 'Discard Draft',
      undoPublishBtn: 'Undo Last Publish',
      exportBtn: 'Export JSON',
      importBtn: 'Import JSON',
      publishedToast: 'Changes published globally for all visitors.',
      restoredPreviousToast: 'Previous published catalog restored.',
      importedDraftToast: 'Draft imported — click "Save & Publish" to make it live.',
      invalidImportToast: 'Invalid catalog backup file.',
      statsActive: 'Active',
      statsPinned: 'Pinned',
      statsAdded: 'Added',
      statsEdited: 'Edited',
      statsHidden: 'Hidden',
      statsBroken: 'Reported Broken',
      tabs: {
        manage: 'Manage Stations',
        add: 'Add Station',
        reorder: 'Rearrange & Pin',
        broken: 'Reported Broken',
        hidden: 'Hidden',
      },
      searchPlaceholder: 'Search Arabic name, English name, or URL...',
      allCategories: 'All Categories',
      sourceFilters: {
        all: 'All',
        added: 'Manager Added',
        edited: 'Edited',
        pinned: 'Pinned First',
      },
      badgeAdded: 'Added',
      badgeEdited: 'Edited',
      badgePinned: 'Pinned',
      testPlay: 'Test Play',
      pinBtn: 'Pin to Top',
      unpinBtn: 'Unpin',
      editBtn: 'Edit',
      hideBtn: 'Hide Globally',
      deleteBtn: 'Delete',
      restoreBtn: 'Restore',
      restoreAllBtn: 'Restore All',
      loadMoreBtn: (remaining) => `Load More (${remaining} remaining)`,
      noMatches: 'No stations match your filter.',
      editTitle: 'Edit Station Details',
      saveStationEdit: 'Save to Draft',
      cancelEdit: 'Cancel',
      addTitle: 'Add New Global Station',
      addSubtitle:
        'Supports direct audio (MP3/AAC), HLS (.m3u8), SoundCloud, and Dailymotion URLs.',
      nameArLabel: 'Arabic Name',
      nameEnLabel: 'English Name',
      descArLabel: 'Arabic Description',
      descEnLabel: 'English Description',
      streamUrlLabel: 'Stream or Track URL',
      detectedTypeLabel: 'Detected Stream Type',
      categoryLabel: 'Category',
      logoUrlLabel: 'Logo URL (optional)',
      bitrateLabel: 'Bitrate kbps (optional)',
      pinOnAddLabel: 'Pin this station to the top immediately',
      addSubmitBtn: 'Add to Draft',
      addedStationToast: 'Station added to draft — click "Save & Publish" to go live.',
      reorderHint:
        'Drag rows to reorder or use Top / Up / Down buttons on mobile. Pinned stations appear in this exact order first.',
      pinTop10StarterBtn: 'Pin Current Top 10 Stations',
      addStationToPinPlaceholder: 'Search a station to add to pinned order...',
      moveTop: 'Top',
      moveUp: 'Up',
      moveDown: 'Down',
      noPinnedEmpty: 'No pinned stations yet. Pin stations from "Manage Stations" or load the current Top 10.',
      noBrokenEmpty: 'No active broken-stream reports right now.',
      noHiddenEmpty: 'No hidden stations right now.',
    },
    offline: {
      buttonLabel: 'Offline',
      modalTitle: 'Offline Library',
      modalSubtitle:
        'Saved Surahs and recordings stay on your device for instant playback anytime — even in Airplane Mode.',
      offlineBanner: 'You are currently offline — saved items below still play normally.',
      onlineStatus: 'Online',
      offlineStatus: 'Offline Mode',
      saveOffline: 'Save offline',
      savedOffline: 'Saved offline',
      downloadingPct: (pct) => `Saving ${pct}%`,
      cancelDownload: 'Cancel download',
      removeOffline: 'Remove from offline',
      clearAll: 'Clear All',
      confirmClearAll: 'Confirm Clear All?',
      storageUsed: (size) => `Storage used: ${size}`,
      savedCount: (count) => `${count} saved`,
      filterSaved: 'Saved',
      emptyTitle: 'No offline downloads yet',
      emptySubtitle:
        'Tap the download icon on any Surah or recorded track to save it on your device for offline listening.',
      searchPlaceholder: 'Search saved downloads...',
      savedToast: (name) => `Saved "${name}" for offline playback.`,
      removedToast: (name) => `Removed "${name}" from offline storage.`,
      failedToast: 'Could not download audio — please check your connection and try again.',
      quotaToast: 'Device browser storage is full — remove some saved items first.',
      clearedToast: 'Cleared all offline downloads.',
    },
  },
};
