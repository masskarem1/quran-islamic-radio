export type AdhkarCategory = 'morning' | 'evening' | 'after_prayer' | 'sleep';

export interface DhikrItem {
  id: string;
  category: AdhkarCategory;
  textAr: string;
  translationEn: string;
  virtueAr?: string;
  virtueEn?: string;
  referenceAr: string;
  referenceEn: string;
  count: number;
}

export interface TasbihPreset {
  id: string;
  textAr: string;
  translationEn: string;
}

const AYAT_AL_KURSI_FULL =
  'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ ﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ﴾';

const SURAH_IKHLAS_FULL =
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ﴾';

const SURAH_FALAQ_FULL =
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ﴾';

const SURAH_NAS_FULL =
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ﴾';

const BAQARAH_LAST_TWO_FULL =
  '﴿آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ﴾';

const SURAH_KAFIRUN_FULL =
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿قُلْ يَا أَيُّهَا الْكَافِرُونَ ۝ لَا أَعْبُدُ مَا تَعْبُدُونَ ۝ وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ ۝ وَلَا أَنَا عَابِدٌ مَّا عَبَدتُّمْ ۝ وَلَا أَنتُمْ عَابِدُونَ مَا أَعْبُدُ ۝ لَكُمْ دِينُكُمْ وَلِيَ دِينِ﴾';

export const ADHKAR_ITEMS: DhikrItem[] = [
  // ======================== أذكار الصباح (حصن المسلم) ========================
  {
    id: 'm-kursi',
    category: 'morning',
    textAr: AYAT_AL_KURSI_FULL,
    translationEn:
      'Ayat al-Kursi (Al-Baqarah 2:255) — Allah, there is no deity except Him, the Ever-Living, the Sustainer of all existence.',
    virtueAr: 'من قرأها حين يصبح أُجير من الجن حتى يمسي.',
    virtueEn: 'Whoever recites it in the morning is protected from jinn until evening.',
    referenceAr: 'سورة البقرة: 255 • رواه الحاكم وصححه الألباني',
    referenceEn: 'Al-Baqarah 2:255 • Al-Hakim (Sahih al-Albani)',
    count: 1,
  },
  {
    id: 'm-ikhlas',
    category: 'morning',
    textAr: SURAH_IKHLAS_FULL,
    translationEn:
      'Surah Al-Ikhlas (112) — Say: He is Allah, One, the Eternal Refuge.',
    virtueAr: 'تُقرأ ثلاث مرات مع الفلق والناس: تكفيك من كل شيء.',
    virtueEn: 'Recite 3 times with Al-Falaq & An-Nas: suffices you against everything.',
    referenceAr: 'سورة الإخلاص • أبو داود والترمذي والنسائي',
    referenceEn: 'Surah 112 • Abu Dawud, Tirmidhi & Nasai',
    count: 3,
  },
  {
    id: 'm-falaq',
    category: 'morning',
    textAr: SURAH_FALAQ_FULL,
    translationEn:
      'Surah Al-Falaq (113) — Say: I seek refuge in the Lord of daybreak.',
    virtueAr: 'تُقرأ ثلاث مرات صباحاً للتحصين والحفظ.',
    virtueEn: 'Recite 3 times in the morning for refuge and protection.',
    referenceAr: 'سورة الفلق • أبو داود والترمذي والنسائي',
    referenceEn: 'Surah 113 • Abu Dawud, Tirmidhi & Nasai',
    count: 3,
  },
  {
    id: 'm-nas',
    category: 'morning',
    textAr: SURAH_NAS_FULL,
    translationEn:
      'Surah An-Nas (114) — Say: I seek refuge in the Lord of mankind.',
    virtueAr: 'تُقرأ ثلاث مرات صباحاً: تكفي من كل شيء بإذن الله.',
    virtueEn: 'Recite 3 times in the morning as protection against all harm.',
    referenceAr: 'سورة الناس • أبو داود والترمذي والنسائي',
    referenceEn: 'Surah 114 • Abu Dawud, Tirmidhi & Nasai',
    count: 3,
  },
  {
    id: 'm-asbahna-mulk',
    category: 'morning',
    textAr:
      'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',
    translationEn:
      'We have reached the morning and all dominion belongs to Allah. My Lord, I ask You for the good of this day and what follows it, and seek refuge from its evil.',
    referenceAr: 'صحيح مسلم (2723)',
    referenceEn: 'Sahih Muslim (2723)',
    count: 1,
  },
  {
    id: 'm-bika-asbahna',
    category: 'morning',
    textAr:
      'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',
    translationEn:
      'O Allah, by Your leave we reach the morning and evening, by You we live and die, and to You is the resurrection.',
    referenceAr: 'سنن الترمذي (3391) وصححه الألباني',
    referenceEn: 'Sunan at-Tirmidhi (3391)',
    count: 1,
  },
  {
    id: 'm-sayyid-istighfar',
    category: 'morning',
    textAr:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    translationEn:
      'Sayyid al-Istighfar: O Allah, You are my Lord, none has the right to be worshipped except You. Forgive me, for none forgives sins except You.',
    virtueAr: 'سيد الاستغفار: من قالها موقناً بها فمات من يومه قبل أن يمسي فهو من أهل الجنة.',
    virtueEn: 'Master Supplication for Forgiveness — whoever says it with conviction and passes away that day enters Paradise.',
    referenceAr: 'صحيح البخاري (6306)',
    referenceEn: 'Sahih al-Bukhari (6306)',
    count: 1,
  },
  {
    id: 'm-ashhaduka',
    category: 'morning',
    textAr:
      'اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ',
    translationEn:
      'O Allah, I have reached the morning calling You, the bearers of Your Throne, Your angels, and all creation to witness that You are Allah alone and Muhammad is Your servant and Messenger.',
    virtueAr: 'من قالها أربع مرات حين يصبح أعتقه الله من النار.',
    virtueEn: 'Whoever recites it 4 times in the morning, Allah frees them from the Fire.',
    referenceAr: 'أبو داود (5069) والبخاري في الأدب المفرد',
    referenceEn: 'Abu Dawud (5069) & Al-Adab al-Mufrad',
    count: 4,
  },
  {
    id: 'm-nimah',
    category: 'morning',
    textAr:
      'اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ',
    translationEn:
      'O Allah, whatever blessing I or any of Your creation have entered the morning with is from You alone; to You belong all praise and gratitude.',
    virtueAr: 'من قالها حين يصبح فقد أدى شكر يومه.',
    virtueEn: 'Whoever says it in the morning has fulfilled the gratitude due for that day.',
    referenceAr: 'أبو داود (5073) والنسائي وحسنه ابن باز',
    referenceEn: 'Abu Dawud (5073) & An-Nasai',
    count: 1,
  },
  {
    id: 'm-aafini',
    category: 'morning',
    textAr:
      'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ',
    translationEn:
      'O Allah, grant health in my body, hearing, and sight. I seek refuge in You from disbelief, poverty, and the torment of the grave.',
    referenceAr: 'أبو داود (5090) وأحمد وحسنه الألباني',
    referenceEn: 'Abu Dawud (5090) & Ahmad',
    count: 3,
  },
  {
    id: 'm-hasbiya',
    category: 'morning',
    textAr:
      'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    translationEn:
      'Allah is sufficient for me; none has the right to be worshipped except Him. Upon Him I rely, and He is the Lord of the Mighty Throne.',
    virtueAr: 'من قالها سبع مرات كفاه الله ما أهمه من أمر الدنيا والآخرة.',
    virtueEn: 'Whoever says it 7 times, Allah suffices them against every worldly and hereafter concern.',
    referenceAr: 'أبو داود (5081) وابن السني وصححه ابن حجر',
    referenceEn: 'Abu Dawud (5081) & Ibn al-Sunni',
    count: 7,
  },
  {
    id: 'm-afwa-afiyah',
    category: 'morning',
    textAr:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ، وَمِنْ خَلْفِي، وَعَنْ يَمِينِي، وَعَنْ شِمَالِي، وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي',
    translationEn:
      'O Allah, I ask You for pardon and well-being in this life and the Hereafter, in my faith, family, and wealth. Shield my faults, calm my fears, and guard me from every direction.',
    referenceAr: 'أبو داود (5074) وابن ماجه وصححه الألباني',
    referenceEn: 'Abu Dawud (5074) & Ibn Majah',
    count: 1,
  },
  {
    id: 'm-alim-alghayb',
    category: 'morning',
    textAr:
      'اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي، وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ، وَأَنْ أَقْتَرِفَ عَلَى نَفْسِي سُوءًا أَوْ أَجُرَّهُ إِلَى مُسْلِمٍ',
    translationEn:
      'O Allah, Knower of the unseen and the seen, Creator of the heavens and earth, I seek refuge in You from the evil of my soul, from Satan and his shirk, and from harming myself or any Muslim.',
    referenceAr: 'أبو داود (5067) والترمذي وصححه الألباني',
    referenceEn: 'Abu Dawud (5067) & Tirmidhi',
    count: 1,
  },
  {
    id: 'm-bismillah-la-yadurru',
    category: 'morning',
    textAr:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    translationEn:
      'In the Name of Allah, with whose Name nothing on earth or in the heavens can cause harm, and He is the All-Hearing, All-Knowing.',
    virtueAr: 'من قالها ثلاث مرات صباحاً لم تصبه فجأة بلاء حتى يمسي.',
    virtueEn: 'Whoever says it 3 times in the morning will not be struck by sudden affliction until evening.',
    referenceAr: 'أبو داود (5088) والترمذي (3388) وصححه الألباني',
    referenceEn: 'Abu Dawud (5088) & Tirmidhi (3388)',
    count: 3,
  },
  {
    id: 'm-raditu',
    category: 'morning',
    textAr:
      'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    translationEn:
      'I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace be upon him) as my Prophet.',
    virtueAr: 'من قالها ثلاث مرات حين يصبح كان حقاً على الله أن يرضيه يوم القيامة.',
    virtueEn: 'Whoever says it 3 times morning & evening, Allah promises to please them on the Day of Judgment.',
    referenceAr: 'أحمد وأبو داود (5072) والترمذي وحسنه ابن باز',
    referenceEn: 'Ahmad, Abu Dawud (5072) & Tirmidhi',
    count: 3,
  },
  {
    id: 'm-hayyu-qayyum',
    category: 'morning',
    textAr:
      'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
    translationEn:
      'O Ever-Living, O Sustainer of all, in Your mercy I seek relief; set right all my affairs and do not leave me to myself even for the blink of an eye.',
    referenceAr: 'الحاكم (1/545) وحسنه الألباني في الصحيحة (227)',
    referenceEn: 'Al-Hakim & As-Sahihah (227)',
    count: 1,
  },
  {
    id: 'm-fitrah',
    category: 'morning',
    textAr:
      'أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ',
    translationEn:
      'We have entered the morning upon the natural religion of Islam, the word of sincerity, the way of Prophet Muhammad, and the creed of Prophet Ibrahim.',
    referenceAr: 'مسند أحمد (3/406) والدارمي وصححه الألباني',
    referenceEn: 'Musnad Ahmad & Ad-Darimi',
    count: 1,
  },
  {
    id: 'm-adada-khalqihi',
    category: 'morning',
    textAr:
      'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ: عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ',
    translationEn:
      'Glory and praise be to Allah, as numerous as His creation, as pleasing to Himself, as heavy as His Throne, and as ink for His words.',
    virtueAr: 'ثلاث مرات صباحاً — تعدل ساعات من الذكر كما أخبر النبي ﷺ أم المؤمنين جويرية.',
    virtueEn: 'Three times in the morning — outweighs hours of remembrance.',
    referenceAr: 'صحيح مسلم (2726)',
    referenceEn: 'Sahih Muslim (2726)',
    count: 3,
  },
  {
    id: 'm-ilman-nafian',
    category: 'morning',
    textAr:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    translationEn:
      'O Allah, I ask You for beneficial knowledge, goodly pure provision, and deeds that are accepted.',
    virtueAr: 'يُقال في الصباح وبعد السلام من صلاة الفجر.',
    virtueEn: 'Recited in the morning and after Fajr prayer.',
    referenceAr: 'سنن ابن ماجه (925) وصححه الألباني',
    referenceEn: 'Sunan Ibn Majah (925)',
    count: 1,
  },
  {
    id: 'm-subhanallah-100',
    category: 'morning',
    textAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    translationEn: 'Glory be to Allah and praise Him.',
    virtueAr: 'من قالها مائة مرة حين يصبح لم يأتِ أحد يوم القيامة بأفضل مما جاء به إلا من زاد عليه.',
    virtueEn: 'Whoever says it 100 times morning & evening brings the greatest reward on Judgment Day.',
    referenceAr: 'صحيح مسلم (2692)',
    referenceEn: 'Sahih Muslim (2692)',
    count: 100,
  },
  {
    id: 'm-tahlil-100',
    category: 'morning',
    textAr:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    translationEn:
      'None has the right to be worshipped except Allah alone without partner; to Him belong sovereignty and praise, and He is Able to do all things.',
    virtueAr:
      'مائة مرة في اليوم (أو عشر مرات، أو مرة عند الكسل): تعدل عتق عشر رقاب وتُكتب مائة حسنة وتكون حرزاً من الشيطان.',
    virtueEn:
      '100 times daily (or 10 times): reward of freeing 10 slaves, 100 good deeds recorded, and a shield from Satan.',
    referenceAr: 'متفق عليه: البخاري (3293) ومسلم (2691)',
    referenceEn: 'Bukhari (3293) & Muslim (2691)',
    count: 100,
  },
  {
    id: 'm-istighfar-100',
    category: 'morning',
    textAr: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    translationEn: 'I seek forgiveness from Allah and repent to Him.',
    virtueAr: 'قال النبي ﷺ: «إني لأستغفر الله في اليوم مائة مرة».',
    virtueEn: 'The Prophet (peace be upon him) sought Allah’s forgiveness 100 times each day.',
    referenceAr: 'صحيح مسلم (2702)',
    referenceEn: 'Sahih Muslim (2702)',
    count: 100,
  },
  {
    id: 'm-salawat-10',
    category: 'morning',
    textAr: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    translationEn: 'O Allah, send prayers and peace upon our Prophet Muhammad.',
    virtueAr: 'من صلى عليّ حين يصبح عشراً أدركته شفاعتي يوم القيامة.',
    virtueEn: 'Whoever sends blessings 10 times morning & evening attains his intercession.',
    referenceAr: 'الطبراني وحسنه الألباني في صحيح الترغيب (659)',
    referenceEn: 'At-Tabarani (Sahih al-Targhib 659)',
    count: 10,
  },

  // ======================== أذكار المساء (حصن المسلم) ========================
  {
    id: 'e-kursi',
    category: 'evening',
    textAr: AYAT_AL_KURSI_FULL,
    translationEn:
      'Ayat al-Kursi (Al-Baqarah 2:255) — Recited in the evening for protection until morning.',
    virtueAr: 'من قرأها حين يمسي أُجير من الجن حتى يصبح.',
    virtueEn: 'Whoever recites it in the evening is protected from jinn until morning.',
    referenceAr: 'سورة البقرة: 255 • رواه الحاكم وصححه الألباني',
    referenceEn: 'Al-Baqarah 2:255 • Al-Hakim (Sahih al-Albani)',
    count: 1,
  },
  {
    id: 'e-ikhlas',
    category: 'evening',
    textAr: SURAH_IKHLAS_FULL,
    translationEn: 'Surah Al-Ikhlas (112) — 3 times each evening.',
    virtueAr: 'تُقرأ ثلاث مرات مع الفلق والناس: تكفيك من كل شيء.',
    virtueEn: 'Recite 3 times with Al-Falaq & An-Nas: suffices you against everything.',
    referenceAr: 'سورة الإخلاص • أبو داود والترمذي والنسائي',
    referenceEn: 'Surah 112 • Abu Dawud, Tirmidhi & Nasai',
    count: 3,
  },
  {
    id: 'e-falaq',
    category: 'evening',
    textAr: SURAH_FALAQ_FULL,
    translationEn: 'Surah Al-Falaq (113) — 3 times each evening.',
    virtueAr: 'تُقرأ ثلاث مرات مساءً للتحصين والحفظ.',
    virtueEn: 'Recite 3 times in the evening for protection.',
    referenceAr: 'سورة الفلق • أبو داود والترمذي والنسائي',
    referenceEn: 'Surah 113 • Abu Dawud, Tirmidhi & Nasai',
    count: 3,
  },
  {
    id: 'e-nas',
    category: 'evening',
    textAr: SURAH_NAS_FULL,
    translationEn: 'Surah An-Nas (114) — 3 times each evening.',
    virtueAr: 'تُقرأ ثلاث مرات مساءً للوقاية من الشرور والوساوس.',
    virtueEn: 'Recite 3 times in the evening for refuge from all evil.',
    referenceAr: 'سورة الناس • أبو داود والترمذي والنسائي',
    referenceEn: 'Surah 114 • Abu Dawud, Tirmidhi & Nasai',
    count: 3,
  },
  {
    id: 'e-amsayna-mulk',
    category: 'evening',
    textAr:
      'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',
    translationEn:
      'We have reached the evening and all dominion belongs to Allah. My Lord, I ask You for the good of this night and what follows it, and seek refuge from its evil.',
    referenceAr: 'صحيح مسلم (2723)',
    referenceEn: 'Sahih Muslim (2723)',
    count: 1,
  },
  {
    id: 'e-bika-amsayna',
    category: 'evening',
    textAr:
      'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ',
    translationEn:
      'O Allah, by Your leave we reach the evening and morning, by You we live and die, and to You is our final return.',
    referenceAr: 'سنن الترمذي (3391) وصححه الألباني',
    referenceEn: 'Sunan at-Tirmidhi (3391)',
    count: 1,
  },
  {
    id: 'e-sayyid-istighfar',
    category: 'evening',
    textAr:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    translationEn:
      'Sayyid al-Istighfar — Sincere evening repentance and seeking forgiveness from Allah.',
    virtueAr: 'من قالها من الليل وهو موقن بها فمات قبل أن يصبح فهو من أهل الجنة.',
    virtueEn: 'Whoever says it at night with conviction and passes away before morning enters Paradise.',
    referenceAr: 'صحيح البخاري (6306)',
    referenceEn: 'Sahih al-Bukhari (6306)',
    count: 1,
  },
  {
    id: 'e-amsaytu-ushhiduka',
    category: 'evening',
    textAr:
      'اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ',
    translationEn:
      'O Allah, I have reached the evening calling You, the bearers of Your Throne, Your angels, and all creation to witness Your Oneness.',
    virtueAr: 'من قالها أربع مرات حين يمسي أعتقه الله من النار.',
    virtueEn: 'Whoever recites it 4 times in the evening, Allah frees them from the Fire.',
    referenceAr: 'أبو داود (5069) والبخاري في الأدب المفرد',
    referenceEn: 'Abu Dawud (5069) & Al-Adab al-Mufrad',
    count: 4,
  },
  {
    id: 'e-nimah',
    category: 'evening',
    textAr:
      'اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ',
    translationEn:
      'O Allah, whatever blessing I or any of Your creation have entered the evening with is from You alone; to You belong all praise and gratitude.',
    virtueAr: 'من قالها حين يمسي فقد أدى شكر ليلته.',
    virtueEn: 'Whoever says it in the evening has fulfilled the gratitude due for that night.',
    referenceAr: 'أبو داود (5073) والنسائي',
    referenceEn: 'Abu Dawud (5073) & An-Nasai',
    count: 1,
  },
  {
    id: 'e-aafini',
    category: 'evening',
    textAr:
      'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ. اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ',
    translationEn:
      'O Allah, grant health in my body, hearing, and sight. I seek refuge in You from disbelief, poverty, and the torment of the grave.',
    referenceAr: 'أبو داود (5090) وأحمد',
    referenceEn: 'Abu Dawud (5090) & Ahmad',
    count: 3,
  },
  {
    id: 'e-hasbiya',
    category: 'evening',
    textAr:
      'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    translationEn:
      'Allah is sufficient for me; none has the right to be worshipped except Him. Upon Him I rely, and He is the Lord of the Mighty Throne.',
    virtueAr: 'من قالها سبع مرات مساءً كفاه الله ما أهمه من أمر الدنيا والآخرة.',
    virtueEn: 'Whoever says it 7 times in the evening, Allah suffices their concerns.',
    referenceAr: 'أبو داود (5081) وابن السني',
    referenceEn: 'Abu Dawud (5081) & Ibn al-Sunni',
    count: 7,
  },
  {
    id: 'e-afwa-afiyah',
    category: 'evening',
    textAr:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ، وَمِنْ خَلْفِي، وَعَنْ يَمِينِي، وَعَنْ شِمَالِي، وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي',
    translationEn:
      'O Allah, I ask You for pardon and well-being in this world and the Hereafter, and protection from all directions.',
    referenceAr: 'أبو داود (5074) وابن ماجه',
    referenceEn: 'Abu Dawud (5074) & Ibn Majah',
    count: 1,
  },
  {
    id: 'e-alim-alghayb',
    category: 'evening',
    textAr:
      'اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي، وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ، وَأَنْ أَقْتَرِفَ عَلَى نَفْسِي سُوءًا أَوْ أَجُرَّهُ إِلَى مُسْلِمٍ',
    translationEn:
      'O Allah, Knower of the unseen and seen, I seek refuge in You from my own soul, from Satan, and from harming any Muslim.',
    referenceAr: 'أبو داود (5067) والترمذي',
    referenceEn: 'Abu Dawud (5067) & Tirmidhi',
    count: 1,
  },
  {
    id: 'e-bismillah-la-yadurru',
    category: 'evening',
    textAr:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    translationEn:
      'In the Name of Allah, with whose Name nothing on earth or in heaven can cause harm.',
    virtueAr: 'من قالها ثلاث مرات مساءً لم تصبه فجأة بلاء حتى يصبح.',
    virtueEn: 'Whoever says it 3 times in the evening will not suffer sudden harm until morning.',
    referenceAr: 'أبو داود (5088) والترمذي (3388)',
    referenceEn: 'Abu Dawud (5088) & Tirmidhi (3388)',
    count: 3,
  },
  {
    id: 'e-raditu',
    category: 'evening',
    textAr:
      'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    translationEn:
      'I am pleased with Allah as my Lord, Islam as my religion, and Muhammad (peace be upon him) as my Prophet.',
    virtueAr: 'من قالها ثلاث مرات مساءً كان حقاً على الله أن يرضيه يوم القيامة.',
    virtueEn: 'Allah promises to please whoever recites it 3 times evening & morning.',
    referenceAr: 'أحمد وأبو داود (5072) والترمذي',
    referenceEn: 'Ahmad, Abu Dawud (5072) & Tirmidhi',
    count: 3,
  },
  {
    id: 'e-hayyu-qayyum',
    category: 'evening',
    textAr:
      'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
    translationEn:
      'O Ever-Living, O Sustainer of all, in Your mercy I seek relief; set right all my affairs.',
    referenceAr: 'الحاكم (1/545) وحسنه الألباني',
    referenceEn: 'Al-Hakim & As-Sahihah (227)',
    count: 1,
  },
  {
    id: 'e-fitrah',
    category: 'evening',
    textAr:
      'أَمْسَيْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ',
    translationEn:
      'We have reached the evening upon the natural religion of Islam, the word of sincerity, and the way of Prophet Muhammad.',
    referenceAr: 'مسند أحمد والدارمي',
    referenceEn: 'Musnad Ahmad & Ad-Darimi',
    count: 1,
  },
  {
    id: 'e-kalimat',
    category: 'evening',
    textAr: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    translationEn:
      'I seek refuge in the perfect words of Allah from the evil of what He has created.',
    virtueAr: 'ثلاث مرات إذا أمسى: تحفظه من لدغ الهوام وكل شر في ليلته.',
    virtueEn: 'Three times in the evening: guards against harmful stings and evil through the night.',
    referenceAr: 'صحيح مسلم (2708، 2709) وأحمد',
    referenceEn: 'Sahih Muslim (2708, 2709) & Ahmad',
    count: 3,
  },
  {
    id: 'e-subhanallah-100',
    category: 'evening',
    textAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    translationEn: 'Glory be to Allah and praise Him (100 times).',
    virtueAr: 'من قالها مائة مرة حين يمسي غُفرت خطاياه ولو كانت مثل زبد البحر.',
    virtueEn: 'Reciting it 100 times in the evening brings immense reward and forgiveness.',
    referenceAr: 'صحيح مسلم (2692)',
    referenceEn: 'Sahih Muslim (2692)',
    count: 100,
  },
  {
    id: 'e-tahlil-10',
    category: 'evening',
    textAr:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    translationEn:
      'None has the right to be worshipped except Allah alone; to Him belong sovereignty and praise, and He is Able to do all things.',
    virtueAr: 'عشر مرات مساءً (أو مرة واحدة عند الكسل).',
    virtueEn: 'Recite 10 times in the evening (or once if weary).',
    referenceAr: 'أبو داود (5077) وابن ماجه وأحمد',
    referenceEn: 'Abu Dawud (5077), Ibn Majah & Ahmad',
    count: 10,
  },
  {
    id: 'e-istighfar-100',
    category: 'evening',
    textAr: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    translationEn: 'I seek forgiveness from Allah and repent to Him.',
    referenceAr: 'صحيح مسلم (2702)',
    referenceEn: 'Sahih Muslim (2702)',
    count: 100,
  },
  {
    id: 'e-salawat-10',
    category: 'evening',
    textAr: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    translationEn: 'O Allah, send prayers and peace upon our Prophet Muhammad.',
    virtueAr: 'من صلى عليّ حين يمسي عشراً أدركته شفاعتي يوم القيامة.',
    virtueEn: 'Recite 10 times in the evening for the Prophet’s intercession.',
    referenceAr: 'الطبراني وحسنه الألباني في صحيح الترغيب (659)',
    referenceEn: 'At-Tabarani (Sahih al-Targhib 659)',
    count: 10,
  },

  // ======================== أذكار بعد السلام من الصلاة المفروضة ========================
  {
    id: 'p-astaghfirullah',
    category: 'after_prayer',
    textAr: 'أَسْتَغْفِرُ اللَّهَ',
    translationEn: 'I seek forgiveness from Allah (3 times).',
    virtueAr: 'كان رسول الله ﷺ إذا انصرف من صلاته استغفر ثلاثاً.',
    virtueEn: 'The Prophet (peace be upon him) sought forgiveness 3 times immediately after Taslim.',
    referenceAr: 'صحيح مسلم (591)',
    referenceEn: 'Sahih Muslim (591)',
    count: 3,
  },
  {
    id: 'p-antassalam',
    category: 'after_prayer',
    textAr:
      'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    translationEn:
      'O Allah, You are Peace and from You comes peace; Blessed are You, O Possessor of Majesty and Honor.',
    referenceAr: 'صحيح مسلم (591، 592)',
    referenceEn: 'Sahih Muslim (591, 592)',
    count: 1,
  },
  {
    id: 'p-la-mania',
    category: 'after_prayer',
    textAr:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ',
    translationEn:
      'None has the right to be worshipped except Allah alone. O Allah, none can withhold what You give, none can give what You withhold, and worldly fortune cannot benefit anyone against Your will.',
    referenceAr: 'متفق عليه: البخاري (844) ومسلم (593)',
    referenceEn: 'Bukhari (844) & Muslim (593)',
    count: 1,
  },
  {
    id: 'p-thana-hasan',
    category: 'after_prayer',
    textAr:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ، لَا إِلَهَ إِلَّا اللَّهُ، وَلَا نَعْبُدُ إِلَّا إِيَّاهُ، لَهُ النِّعْمَةُ وَلَهُ الْفَضْلُ وَلَهُ الثَّنَاءُ الْحَسَنُ، لَا إِلَهَ إِلَّا اللَّهُ مُخْلِصِينَ لَهُ الدِّينَ وَلَوْ كَرِهَ الْكَافِرُونَ',
    translationEn:
      'There is no power nor strength except through Allah; we worship none but Him; to Him belong favor, grace, and all good praise, sincere to Him in faith.',
    referenceAr: 'صحيح مسلم (594)',
    referenceEn: 'Sahih Muslim (594)',
    count: 1,
  },
  {
    id: 'p-ainni',
    category: 'after_prayer',
    textAr:
      'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ',
    translationEn:
      'O Allah, help me to remember You, give thanks to You, and worship You in excellence.',
    virtueAr: 'أوصى النبي ﷺ معاذ بن جبل ألا يدع قولها دبر كل صلاة.',
    virtueEn: 'Prophetic counsel to Mu’adh ibn Jabal after every obligatory prayer.',
    referenceAr: 'أبو داود (1522) والنسائي وصححه الألباني',
    referenceEn: 'Abu Dawud (1522) & An-Nasai',
    count: 1,
  },
  {
    id: 'p-subhanallah-33',
    category: 'after_prayer',
    textAr: 'سُبْحَانَ اللَّهِ',
    translationEn: 'Glory be to Allah (33 times).',
    virtueAr: 'مع 33 تحميدة و33 تكبيرة وتمام المائة: غُفرت خطاياه وإن كانت مثل زبد البحر.',
    virtueEn: '33x SubhanAllah, 33x Alhamdulillah, 33x Allahu Akbar + Tahlil = sins forgiven.',
    referenceAr: 'صحيح مسلم (597)',
    referenceEn: 'Sahih Muslim (597)',
    count: 33,
  },
  {
    id: 'p-alhamdulillah-33',
    category: 'after_prayer',
    textAr: 'الْحَمْدُ لِلَّهِ',
    translationEn: 'Praise be to Allah (33 times).',
    referenceAr: 'صحيح مسلم (597)',
    referenceEn: 'Sahih Muslim (597)',
    count: 33,
  },
  {
    id: 'p-allahuakbar-33',
    category: 'after_prayer',
    textAr: 'اللَّهُ أَكْبَرُ',
    translationEn: 'Allah is the Greatest (33 times).',
    referenceAr: 'صحيح مسلم (597)',
    referenceEn: 'Sahih Muslim (597)',
    count: 33,
  },
  {
    id: 'p-tamam-100',
    category: 'after_prayer',
    textAr:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    translationEn:
      'Completing the hundredth count: None has the right to be worshipped except Allah alone; to Him belong sovereignty and praise.',
    referenceAr: 'صحيح مسلم (597)',
    referenceEn: 'Sahih Muslim (597)',
    count: 1,
  },
  {
    id: 'p-kursi',
    category: 'after_prayer',
    textAr: AYAT_AL_KURSI_FULL,
    translationEn: 'Ayat al-Kursi (Al-Baqarah 2:255) after every obligatory prayer.',
    virtueAr: 'من قرأها دبر كل صلاة مكتوبة لم يمنعه من دخول الجنة إلا أن يموت.',
    virtueEn: 'Whoever recites it after every obligatory prayer, nothing stands between them and Paradise except death.',
    referenceAr: 'النسائي في عمل اليوم والليلة (100) وصححه الألباني',
    referenceEn: 'An-Nasai (100) & Sahih al-Jami',
    count: 1,
  },
  {
    id: 'p-ikhlas',
    category: 'after_prayer',
    textAr: SURAH_IKHLAS_FULL,
    translationEn: 'Surah Al-Ikhlas (112) after every prayer.',
    virtueAr: 'مرة بعد الظهر والعصر والعشاء، وثلاث مرات بعد الفجر والمغرب.',
    virtueEn: '1x after Dhuhr, Asr & Isha; 3x after Fajr & Maghrib.',
    referenceAr: 'أبو داود (1523) والنسائي والترمذي',
    referenceEn: 'Abu Dawud (1523), An-Nasai & Tirmidhi',
    count: 1,
  },
  {
    id: 'p-falaq',
    category: 'after_prayer',
    textAr: SURAH_FALAQ_FULL,
    translationEn: 'Surah Al-Falaq (113) after every prayer.',
    virtueAr: 'مرة بعد الظهر والعصر والعشاء، وثلاث مرات بعد الفجر والمغرب.',
    virtueEn: '1x after Dhuhr, Asr & Isha; 3x after Fajr & Maghrib.',
    referenceAr: 'أبو داود (1523) والنسائي والترمذي',
    referenceEn: 'Abu Dawud (1523), An-Nasai & Tirmidhi',
    count: 1,
  },
  {
    id: 'p-nas',
    category: 'after_prayer',
    textAr: SURAH_NAS_FULL,
    translationEn: 'Surah An-Nas (114) after every prayer.',
    virtueAr: 'مرة بعد الظهر والعصر والعشاء، وثلاث مرات بعد الفجر والمغرب.',
    virtueEn: '1x after Dhuhr, Asr & Isha; 3x after Fajr & Maghrib.',
    referenceAr: 'أبو داود (1523) والنسائي والترمذي',
    referenceEn: 'Abu Dawud (1523), An-Nasai & Tirmidhi',
    count: 1,
  },
  {
    id: 'p-yuhyi-yumeet-10',
    category: 'after_prayer',
    textAr:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    translationEn:
      'None has the right to be worshipped except Allah alone; He gives life and causes death, and He is Able to do all things.',
    virtueAr: 'تُقال عشر مرات بعد صلاة المغرب وصلاة الفجر.',
    virtueEn: 'Recite 10 times specifically after Maghrib and Fajr prayers.',
    referenceAr: 'الترمذي (3474) وأحمد وزاد المعاد (1/300)',
    referenceEn: 'Tirmidhi (3474) & Ahmad',
    count: 10,
  },
  {
    id: 'p-fajr-ilm',
    category: 'after_prayer',
    textAr:
      'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    translationEn:
      'O Allah, I ask You for beneficial knowledge, pure provision, and accepted deeds.',
    virtueAr: 'يُقال بعد السلام من صلاة الفجر.',
    virtueEn: 'Recited after Taslim of the Fajr prayer.',
    referenceAr: 'ابن ماجه (925) وصححه الألباني',
    referenceEn: 'Ibn Majah (925)',
    count: 1,
  },

  // ======================== أذكار النوم (حصن المسلم) ========================
  {
    id: 's-kursi',
    category: 'sleep',
    textAr: AYAT_AL_KURSI_FULL,
    translationEn:
      'Ayat al-Kursi (Al-Baqarah 2:255) when lying down to sleep.',
    virtueAr: 'لا يزال عليك من الله حافظ ولا يقربك شيطان حتى تصبح.',
    virtueEn: 'A guardian from Allah remains over you and no devil approaches until morning.',
    referenceAr: 'صحيح البخاري (2311، 5010)',
    referenceEn: 'Sahih al-Bukhari (2311, 5010)',
    count: 1,
  },
  {
    id: 's-baqarah-end',
    category: 'sleep',
    textAr: BAQARAH_LAST_TWO_FULL,
    translationEn:
      'The last two verses of Surah Al-Baqarah (2:285–286) before sleeping.',
    virtueAr: 'الآيتان من آخر سورة البقرة من قرأهما في ليلة كفتاه.',
    virtueEn: 'Whoever recites the last two verses of Al-Baqarah at night, they will suffice them.',
    referenceAr: 'متفق عليه: البخاري (5009) ومسلم (807)',
    referenceEn: 'Bukhari (5009) & Muslim (807)',
    count: 1,
  },
  {
    id: 's-ikhlas',
    category: 'sleep',
    textAr: SURAH_IKHLAS_FULL,
    translationEn:
      'Gather your palms, blow gently into them, and recite Surah Al-Ikhlas along with Al-Falaq & An-Nas, then wipe over your head, face, and body (3 times).',
    virtueAr: 'يجمع كفيه وينفث فيهما ويقرأ الإخلاص والفلق والناس ويمسح ما استطاع من جسده ثلاث مرات.',
    virtueEn: 'Recite into cupped palms with Al-Falaq & An-Nas and wipe over the body (3 rounds).',
    referenceAr: 'متفق عليه: البخاري (5017) ومسلم (2192)',
    referenceEn: 'Bukhari (5017) & Muslim (2192)',
    count: 3,
  },
  {
    id: 's-falaq',
    category: 'sleep',
    textAr: SURAH_FALAQ_FULL,
    translationEn:
      'Surah Al-Falaq (113) recited into cupped palms before wiping the body (3 rounds).',
    referenceAr: 'متفق عليه: البخاري (5017) ومسلم (2192)',
    referenceEn: 'Bukhari (5017) & Muslim (2192)',
    count: 3,
  },
  {
    id: 's-nas',
    category: 'sleep',
    textAr: SURAH_NAS_FULL,
    translationEn:
      'Surah An-Nas (114) recited into cupped palms before wiping the body (3 rounds).',
    referenceAr: 'متفق عليه: البخاري (5017) ومسلم (2192)',
    referenceEn: 'Bukhari (5017) & Muslim (2192)',
    count: 3,
  },
  {
    id: 's-kafirun',
    category: 'sleep',
    textAr: SURAH_KAFIRUN_FULL,
    translationEn:
      'Surah Al-Kafirun (109) before sleeping — freedom from polytheism.',
    virtueAr: 'اقرأ ﴿قُلْ يَا أَيُّهَا الْكَافِرُونَ﴾ ثم نم على خاتمتها، فإنها براءة من الشرك.',
    virtueEn: 'Recite Surah Al-Kafirun last before sleep; it is a declaration of freedom from shirk.',
    referenceAr: 'أبو داود (5055) والترمذي (3403) وصححه الألباني',
    referenceEn: 'Abu Dawud (5055) & Tirmidhi (3403)',
    count: 1,
  },
  {
    id: 's-bismika',
    category: 'sleep',
    textAr:
      'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ',
    translationEn:
      'In Your Name, my Lord, I lie down and in Your Name I rise. If You take my soul, have mercy on it; if You return it, protect it as You protect Your righteous servants.',
    referenceAr: 'متفق عليه: البخاري (6320) ومسلم (2714)',
    referenceEn: 'Bukhari (6320) & Muslim (2714)',
    count: 1,
  },
  {
    id: 's-khalaqta-nafsi',
    category: 'sleep',
    textAr:
      'اللَّهُمَّ إِنَّكَ خَلَقْتَ نَفْسِي وَأَنْتَ تَوَفَّاهَا، لَكَ مَمَاتُهَا وَمَحْيَاهَا، إِنْ أَحْيَيْتَهَا فَاحْفَظْهَا، وَإِنْ أَمَتَّهَا فَاغْفِرْ لَهَا، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ',
    translationEn:
      'O Allah, You created my soul and take it back; unto You belong its death and life. Protect it if You keep it alive, forgive it if You take it, and grant me well-being.',
    referenceAr: 'صحيح مسلم (2712)',
    referenceEn: 'Sahih Muslim (2712)',
    count: 1,
  },
  {
    id: 's-qini-adhabak',
    category: 'sleep',
    textAr:
      'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ',
    translationEn:
      'O Allah, protect me from Your punishment on the Day You resurrect Your servants.',
    virtueAr: 'كان يضع يده اليمنى تحت خده الأيمن ويقولها ثلاث مرات.',
    virtueEn: 'Placed his right hand beneath his right cheek and said it 3 times.',
    referenceAr: 'أبو داود (5045) والترمذي (3398) وصححه الألباني',
    referenceEn: 'Abu Dawud (5045) & Tirmidhi (3398)',
    count: 3,
  },
  {
    id: 's-amutu-wa-ahya',
    category: 'sleep',
    textAr: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    translationEn: 'In Your Name, O Allah, I die and I live.',
    referenceAr: 'صحيح البخاري (6312، 6324)',
    referenceEn: 'Sahih al-Bukhari (6312, 6324)',
    count: 1,
  },
  {
    id: 's-subhanallah-33',
    category: 'sleep',
    textAr: 'سُبْحَانَ اللَّهِ',
    translationEn: 'Glory be to Allah (33 times before sleeping).',
    virtueAr: 'وصية النبي ﷺ لفاطمة وعلي رضي الله عنهما: خير لكما من خادم.',
    virtueEn: 'Prophetic gift to Fatimah & Ali: better for you than a helper.',
    referenceAr: 'متفق عليه: البخاري (3113) ومسلم (2727)',
    referenceEn: 'Bukhari (3113) & Muslim (2727)',
    count: 33,
  },
  {
    id: 's-alhamdulillah-33',
    category: 'sleep',
    textAr: 'الْحَمْدُ لِلَّهِ',
    translationEn: 'Praise be to Allah (33 times before sleeping).',
    referenceAr: 'متفق عليه: البخاري (3113) ومسلم (2727)',
    referenceEn: 'Bukhari (3113) & Muslim (2727)',
    count: 33,
  },
  {
    id: 's-allahuakbar-34',
    category: 'sleep',
    textAr: 'اللَّهُ أَكْبَرُ',
    translationEn: 'Allah is the Greatest (34 times before sleeping).',
    referenceAr: 'متفق عليه: البخاري (3113) ومسلم (2727)',
    referenceEn: 'Bukhari (3113) & Muslim (2727)',
    count: 34,
  },
  {
    id: 's-aslamtu-nafsi',
    category: 'sleep',
    textAr:
      'اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ',
    translationEn:
      'O Allah, I submit my soul to You, entrust my affair to You, turn my face to You, and rely upon You in hope and awe. I believe in Your Book and Your Prophet.',
    virtueAr: 'اجعلهن آخر ما تقول، فإن متّ من ليلتك متّ على الفطرة.',
    virtueEn: 'Make these your last words before sleep; if you pass that night, you die upon the Fitrah.',
    referenceAr: 'متفق عليه: البخاري (6311) ومسلم (2710)',
    referenceEn: 'Bukhari (6311) & Muslim (2710)',
    count: 1,
  },
  {
    id: 's-atamana-wa-saqana',
    category: 'sleep',
    textAr:
      'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا، وَكَفَانَا وَآوَانَا، فَكَمْ مِمَّنْ لَا كَافِيَ لَهُ وَلَا مُؤْوِيَ',
    translationEn:
      'Praise be to Allah who fed us, gave us drink, sufficed us, and sheltered us; how many have none to suffice or shelter them.',
    referenceAr: 'صحيح مسلم (2715)',
    referenceEn: 'Sahih Muslim (2715)',
    count: 1,
  },
];

export const TASBIH_PRESETS: TasbihPreset[] = [
  {
    id: 'subhanallah',
    textAr: 'سُبْحَانَ اللَّهِ',
    translationEn: 'SubhanAllah — Glory be to Allah',
  },
  {
    id: 'alhamdulillah',
    textAr: 'الْحَمْدُ لِلَّهِ',
    translationEn: 'Alhamdulillah — Praise be to Allah',
  },
  {
    id: 'allahuakbar',
    textAr: 'اللَّهُ أَكْبَرُ',
    translationEn: 'Allahu Akbar — Allah is the Greatest',
  },
  {
    id: 'lailaha',
    textAr: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    translationEn: 'La ilaha illa Allah wahdahu la sharika lah',
  },
  {
    id: 'astaghfirullah',
    textAr: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ',
    translationEn: 'Astaghfirullah al-Azim wa atubu ilayh',
  },
  {
    id: 'salawat',
    textAr: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    translationEn: 'Allahumma salli wa sallim ala Nabiyyina Muhammad',
  },
];
