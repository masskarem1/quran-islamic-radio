import { QURAN_SURAHS } from '../data/recordedQuran';

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const LATIN_WORD_RE = /\b[A-Za-z][A-Za-z0-9'’-]*\b/g;
const ARABIC_WORD_RE = /[\u0621-\u064A\u0671-\u06D3]+/g;

function normalizeAr(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .trim();
}

function precleanRawLatin(text: string): string {
  return text
    .replace(/<[^>]{1,24}>/g, '') // strip stream tag suffixes like <24kb aac+>
    .replace(/^(?:OmniRadio|Irtiqaa Way Radio)\s*[-–—:]\s*/i, '')
    .replace(/[\u0060\u2018\u2019\u02BB]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Phrases ordered from longest/most-specific classical titles to shorter tokens.
 * Canonical Islamic books, Hadith compilations, scholars, and Qira'at narrations
 * follow classical Arabic orthography with diacritics (التشكيل الصحيح).
 */
type EnToArReplacement = string | ((substring: string, ...args: string[]) => string);

const EN_TO_AR_PHRASES: Array<[RegExp, EnToArReplacement]> = [
  // Canonical Hadith Collections (كتب الحديث والسنة الستة وغيرها بالتشكيل الصحيح)
  [/\bsahih\s+al[-\s]?bukhari(?:\s+in\s+english)?\b/gi, (m) =>
    /in\s+english/i.test(m)
      ? 'صَحِيحُ الْبُخَارِيِّ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'صَحِيحُ الْبُخَارِيِّ'],
  [/\bsahih\s+muslim(?:\s+in\s+english)?\b/gi, (m) =>
    /in\s+english/i.test(m)
      ? 'صَحِيحُ مُسْلِمٍ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'صَحِيحُ مُسْلِمٍ'],
  [/\bsunan\s+abu\s+daw(?:ud|ood)(?:\s+(?:in\s+)?english)?\b/gi, (m) =>
    /english/i.test(m)
      ? 'سُنَنُ أَبِي دَاوُدَ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'سُنَنُ أَبِي دَاوُدَ'],
  [/\bjami'?\s+at[-\s]?tirmidhi(?:\s+in\s+english)?\b/gi, (m) =>
    /in\s+english/i.test(m)
      ? 'جَامِعُ التِّرْمِذِيِّ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'جَامِعُ التِّرْمِذِيِّ'],
  [/\bsunan\s+at[-\s]?tirmidhi(?:\s+in\s+english)?\b/gi, (m) =>
    /in\s+english/i.test(m)
      ? 'سُنَنُ التِّرْمِذِيِّ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'سُنَنُ التِّرْمِذِيِّ'],
  [/\bsunan\s+an[-\s]?nasa'?i(?:\s+(?:in\s+)?english)?\b/gi, (m) =>
    /english/i.test(m)
      ? 'سُنَنُ النَّسَائِيِّ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'سُنَنُ النَّسَائِيِّ'],
  [/\bsunan\s+ibn\s+majah(?:\s+in\s+english)?\b/gi, (m) =>
    /in\s+english/i.test(m)
      ? 'سُنَنُ ابْنِ مَاجَهْ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'سُنَنُ ابْنِ مَاجَهْ'],
  [/\bsunan\s+ad[-\s]?darimi\b/gi, 'سُنَنُ الدَّارِمِيِّ'],
  [/\bmuwatta\s+(?:imam\s+)?malik(?:\s+in\s+english)?\b/gi, (m) =>
    /in\s+english/i.test(m)
      ? 'مُوَطَّأُ الإِمَامِ مَالِكٍ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'مُوَطَّأُ الإِمَامِ مَالِكٍ'],
  [/\bmusnad\s+ahmad\s+ibn\s+hanbal\b/gi, 'مُسْنَدُ الإِمَامِ أَحْمَدَ بْنِ حَنْبَلٍ'],
  [/\bmusnad\s+ahmad\b/gi, 'مُسْنَدُ الإِمَامِ أَحْمَدَ'],
  [/\bmusnad\s+abu\s+hurairah\b/gi, 'مُسْنَدُ أَبِي هُرَيْرَةَ'],
  [/\babu\s+said\s+al[-\s]?khudri\s+to\s+anas\b/gi, 'مِنْ مُسْنَدِ أَبِي سَعِيدٍ الخُدْرِيِّ إِلَى أَنَسٍ'],
  [/\banas\s+ibn\s+malik\s+to\s+jabir\b/gi, 'مِنْ مُسْنَدِ أَنَسِ بْنِ مَالِكٍ إِلَى جَابِرٍ'],
  [/\bmakkans\s+to\s+syrians\b/gi, 'مُسْنَدُ المَكِّيِّينَ إِلَى الشَّامِيِّينَ'],
  [/\bsyrians\s+to\s+kufans\b/gi, 'مُسْنَدُ الشَّامِيِّينَ إِلَى الكُوفِيِّينَ'],
  [/\bbasrans\s+to\s+ansar\b/gi, 'مُسْنَدُ البَصْرِيِّينَ إِلَى الأَنْصَارِ'],
  [/\baisha\s+to\s+women\b/gi, 'مُسْنَدُ عَائِشَةَ رَضِيَ اللَّهُ عَنْهَا وَالنِّسَاءِ'],
  [/\bansar\b/gi, 'مُسْنَدُ الأَنْصَارِ'],
  [/\bal[-\s]?adab\s+al[-\s]?mufrad\b/gi, 'الأَدَبُ المُفْرَدُ'],
  [/\briyad\s+as[-\s]?salihin(?:\s+in\s+english)?\b/gi, (m) =>
    /in\s+english/i.test(m)
      ? 'رِيَاضُ الصَّالِحِينَ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'رِيَاضُ الصَّالِحِينَ'],
  [/\b40\s+hadith\s+of\s+an\s+nawawi(?:\s+in\s+english)?\b/gi, (m) =>
    /in\s+english/i.test(m)
      ? 'الأَرْبَعُونَ النَّوَوِيَّةُ بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'
      : 'الأَرْبَعُونَ النَّوَوِيَّةُ'],

  // Seerah, Tafsir, Tajweed, Ulum al-Quran & Fatwas
  [/\bar[-\s]?raheeq\s+al[-\s]?makhtum\b/gi, 'الرَّحِيقُ المَخْتُومُ'],
  [/\bmukhtasar\s+sirat\s+al[-\s]?rasul\b/gi, 'مُخْتَصَرُ سِيرَةِ الرَّسُولِ ﷺ'],
  [/\blulu\s+al[-\s]?maknun\s+fi\s+seera\s+al[-\s]?nabi\b/gi, 'اللُّؤْلُؤُ المَكْنُونُ فِي سِيرَةِ النَّبِيِّ ﷺ'],
  [/\bfunun\s+al[-\s]?afnan\s+fi\s+ajaib\s+ulum\s+al[-\s]?quran\b/gi, 'فُنُونُ الأَفْنَانِ فِي عَجَائِبِ عُلُومِ القُرْآنِ'],
  [/\bmabahith\s+fi\s+ulum\s+al[-\s]?quran\b/gi, 'مَبَاحِثُ فِي عُلُومِ القُرْآنِ'],
  [/\bal[-\s]?ameed\s+fi\s+ilm\s+al[-\s]?tajweed\b/gi, 'العَمِيدُ فِي عِلْمِ التَّجْوِيدِ'],
  [/\bghayat\s+al[-\s]?mureed\s+fi\s+ilm\s+al[-\s]?tajweed\b/gi, 'غَايَةُ المُرِيدِ فِي عِلْمِ التَّجْوِيدِ'],
  [/\bal[-\s]?tafseer\s+al[-\s]?mawdui\s+il[-\s]?ayat\s+al[-\s]?tawheed\s+fi\s+al[-\s]?quran\b/gi, 'التَّفْسِيرُ المَوْضُوعِيُّ لِآيَاتِ التَّوْحِيدِ فِي القُرْآنِ'],
  [/\btafsir\s+al[-\s]?muyassar\b/gi, 'التَّفْسِيرُ المُيَسَّرُ'],
  [/\btafsir\s+(?:sheikh\s+|by\s+)?al[-\s]?sa'?di(?:\s+in\s+arabic)?\b/gi, 'تَفْسِيرُ الشَّيْخِ السَّعْدِيِّ'],
  [/\btafsir\s+by\s+al[-\s]?sha'?rawi\b/gi, 'تَفْسِيرُ الشَّيْخِ الشَّعْرَاوِيِّ'],
  [/\bfatwas\s+by\s+ibn\s+'?uthaymin\b/gi, 'فَتَاوَى الشَّيْخِ ابْنِ عُثَيْمِينَ'],
  [/\bprophetic\s+hadith\b/gi, 'الحَدِيثُ النَّبَوِيُّ'],
  [/\bal[-\s]?mushaf\s+al[-\s]?mu'?allim\b/gi, 'المُصْحَفُ المُعَلِّمُ'],
  [/\bal[-\s]?mushaf\s+al[-\s]?mujawwad\b/gi, 'المُصْحَفُ المُجَوَّدُ'],
  [/\bal[-\s]?mushaf\s+al[-\s]?murattal\b/gi, 'المُصْحَفُ المُرَتَّلُ'],

  // Ten Canonical Qira'at & Riwayat (القراءات العشر المتواترة بالتشكيل الصحيح)
  [/\bquran\s+recitation\s+with\s+the\s+reading\s+of\b/gi, 'تِلَاوَةُ القُرْآنِ الكَرِيمِ بِرِوَايَةِ'],
  [/\breading\s+of\s+al[-\s]?mushaf\s+al[-\s]?murattal\s+of\b/gi, 'المُصْحَفُ المُرَتَّلُ بِرِوَايَةِ'],
  [/\b(?:quran\s+)?(?:reading|recitation)\s+of\b/gi, 'قِرَاءَةُ'],
  [/\bquran\s+recitation\s+by\b/gi, 'تِلَاوَاتُ الْقُرْآنِ الْكَرِيمِ بِصَوْتِ'],
  [/\babu\s+al[-\s]?harith\s+from\s+al[-\s]?kisai(?:\s+from\s+al[-\s]?kisai)?\b/gi, 'أَبِي الحَارِثِ عَنِ الكِسَائِيِّ'],
  [/\bal[-\s]?duri\s+from\s+abu\s+amr\b/gi, 'الدُّورِيِّ عَنْ أَبِي عَمْرٍو'],
  [/\bal[-\s]?susi\s+from\s+abu\s+amr\b/gi, 'السُّوسِيِّ عَنْ أَبِي عَمْرٍو'],
  [/\bibn\s+jummaz\s+from\s+abu\s+jafar\b/gi, 'ابْنِ جَمَّازٍ عَنْ أَبِي جَعْفَرٍ'],
  [/\bkhalaf\s+from\s+hamzah\b/gi, 'خَلَفٍ عَنْ حَمْزَةَ'],
  [/\bqalun\s+from\s+nafi\b/gi, 'قَالُونَ عَنْ نَافِعٍ'],
  [/\bwarsh\s+from\s+nafi'?\b/gi, 'وَرْشٍ عَنْ نَافِعٍ'],
  [/\bruways\s+from\s+yaqub\s+al[-\s]?hadrami\b/gi, 'رُوَيْسٍ عَنْ يَعْقُوبَ الحَضْرَمِيِّ'],
  [/\bruh\s+from\s+ya'?qub\s+al[-\s]?hadrami\b/gi, 'رَوْحٍ عَنْ يَعْقُوبَ الحَضْرَمِيِّ'],
  [/\bal[-\s]?bizzi\s+from\s+ibn\s+kathir\b/gi, 'البَزِّيِّ عَنِ ابْنِ كَثِيرٍ'],
  [/\bibn\s+dhakwan\s+from\s+ibn\s+'?amir\b/gi, 'ابْنِ ذَكْوَانَ عَنِ ابْنِ عَامِرٍ'],
  [/\bshu'?bah\s+from\s+'?asim(?:\s+ibn\s+abi\s+al[-\s]?nujud)?\b/gi, 'شُعْبَةَ عَنْ عَاصِمِ بْنِ أَبِي النَّجُودِ'],

  // Translations & Companions Phrases
  [/\btranslation\s+of\s+the\s+quran\s+in\b/gi, 'تَرْجَمَةُ مَعَانِي القُرْآنِ بِاللُّغَةِ'],
  [/\bquran\s+translation\b/gi, 'تَرْجَمَةُ مَعَانِي القُرْآنِ'],
  [/\bwith\s+english\s+translation\b/gi, 'مَعَ التَّرْجَمَةِ الإِنْجِلِيزِيَّةِ'],
  [/\bwith\s+french\s+translation\b/gi, 'مَعَ التَّرْجَمَةِ الفَرَنْسِيَّةِ'],
  [/\bwith\s+spanish\s+translation\s*\(\s*latin\s+america\s*\)/gi, 'مَعَ التَّرْجَمَةِ الإِسْبَانِيَّةِ (أَمْرِيكَا اللَّاتِينِيَّةُ)'],
  [/\bwith\s+spanish\s+translation\b/gi, 'مَعَ التَّرْجَمَةِ الإِسْبَانِيَّةِ'],
  [/\bof\s+latin\s+america\b/gi, 'لِأَمْرِيكَا اللَّاتِينِيَّةِ'],
  [/\bbook\s+(\d+)\s+to\s+book\s+(\d+)\b/gi, 'الكِتَابُ $1 إِلَى $2'],
  [/\bbook\s+(\d+)\b/gi, 'الكِتَابُ $1'],
  [/\bin\s+english\b/gi, 'بِاللُّغَةِ الإِنْجِلِيزِيَّةِ'],
  [/\bin\s+arabic\b/gi, 'بِاللُّغَةِ العَرَبِيَّةِ'],
  [/\bin\s+russian\b/gi, 'بِاللُّغَةِ الرُّوسِيَّةِ'],
  [/\bin\s+swahili\b/gi, 'بِاللُّغَةِ السَّوَاحِيلِيَّةِ'],
  [/\bin\s+amharic\b/gi, 'بِاللُّغَةِ الأَمْهَرِيَّةِ'],
  [/\bin\s+fulani\b/gi, 'بِاللُّغَةِ الفُلَانِيَّةِ'],

  // Core Islamic Broadcast Phrases
  [/\bholy\s+quran\s+radio\s+from\s+sharjah\b/gi, 'إِذَاعَةُ الْقُرْآنِ الْكَرِيمِ مِنَ الشَّارِقَةِ'],
  [/\bholy\s+quran\s+radio\s+cairo\b/gi, 'إِذَاعَةُ الْقُرْآنِ الْكَرِيمِ مِنَ الْقَاهِرَةِ'],
  [/\bholy\s+quran\s+radio\b/gi, 'إِذَاعَةُ الْقُرْآنِ الْكَرِيمِ'],
  [/\bquran\s+radio\s+from\s+sharjah\b/gi, 'إِذَاعَةُ الْقُرْآنِ الْكَرِيمِ مِنَ الشَّارِقَةِ'],
  [/\bquran\s+radio\s+station[-\s]*nablus\b/gi, 'إِذَاعَةُ الْقُرْآنِ الْكَرِيمِ — نَابْلُسُ'],
  [/\bquran\s+program\s+oman\b/gi, 'إِذَاعَةُ الْقُرْآنِ الْكَرِيمِ — عُمَانُ'],
  [/\bquran\s+for\s+the\s+soul\b/gi, 'الْقُرْآنُ لِصَفَاءِ الرُّوحِ'],
  [/\bholy\s+quran\b/gi, 'الْقُرْآنُ الْكَرِيمُ'],
  [/\bnoble\s+quran\b/gi, 'الْقُرْآنُ الْكَرِيمُ'],
  [/\bal[-\s]?qur'?an(?:\s+al[-\s]?kar[ei]{1,2}m)?\b/gi, 'الْقُرْآنُ الْكَرِيمُ'],
  [/\bquran\s+kareem\b/gi, 'الْقُرْآنُ الْكَرِيمُ'],
  [/\bthe\s+quran\b/gi, 'الْقُرْآنُ الْكَرِيمُ'],
  [/\bayat\s+al\s+quran\b/gi, 'آيَاتُ القُرْآنِ'],
  [/\brabee\s+al\s+qloub\b/gi, 'رَبِيعُ القُلُوبِ'],
  [/\bvoice\s+of\s+islam\b/gi, 'صَوْتُ الإِسْلَامِ'],
  [/\bsunnah\s+(?:radio|fm)?\b/gi, 'السُّنَّةُ النَّبَوِيَّةُ'],
  [/\btarbiyah\s+sunnah\b/gi, 'تَرْبِيَةُ السُّنَّةِ'],
  [/\bal[-\s]?ruqyah(?:\s+al[-\s]?shariy?yah)?\b/gi, 'الرُّقْيَةُ الشَّرْعِيَّةُ'],
  [/\bruqyah(?:\s+shariy?yah)?\b/gi, 'الرُّقْيَةُ الشَّرْعِيَّةُ'],
  [/\bmakkah\s+live\b/gi, 'مَكَّةُ المُكَرَّمَةُ مُبَاشِر'],
  [/\bmadinah\s+live\b/gi, 'المَدِينَةُ المُنَوَّرَةُ مُبَاشِر'],
  [/\bsurah\s+(?:al[-\s]?)?baqarah\b/gi, 'سُورَةُ البَقَرَةِ'],
  [/\badh?kar\b|\bazkar\b/gi, 'الأَذْكَارُ'],
  [/\badhan\b/gi, 'الأَذَانُ'],
  [/\bseerah\b|\bsirah\b/gi, 'السِّيرَةُ النَّبَوِيَّةُ'],
  [/\bfatwas?\b|\bfatawa\b/gi, 'فَتَاوَى'],
  [/\bhadith\b|\bhadiths\b/gi, 'الحَدِيثُ النَّبَوِيُّ'],
  [/\bfiqh\b/gi, 'الفِقْهُ الإِسْلَامِيُّ'],
  [/\btafsi[eo]?r\b|\btafseer\b/gi, 'تَفْسِيرُ القُرْآنِ'],
  [/\btarjemah\b|\btranslation(?:s)?\b/gi, 'تَرْجَمَةُ مَعَانِي القُرْآنِ'],
  [/\brecit(?:ation|ations|er)\b|\btilaw(?:ah|at)\b/gi, 'تِلَاوَاتٌ قُرْآنِيَّةٌ'],
  [/\bmurattal\b/gi, 'مُرَتَّل'],
  [/\bmujawwad\b|\bmojawwad\b/gi, 'مُجَوَّد'],
  [/\bmu'?allim\b|\bmoallim\b/gi, 'المُصْحَفُ المُعَلِّمُ'],
  [/\bradio\s+(?:quran|coran)\b|\b(?:quran|coran)\s+radio\b/gi, 'إِذَاعَةُ القُرْآنِ الكَرِيمِ'],
  [/\bquran\b|\bcoran\b|\bkoran\b|\bkuran\b/gi, 'القُرْآنُ'],
  [/\bislamic\b|\bislami\b|\bislam\b|\bizlam\b/gi, 'الإِسْلَامِيَّةُ'],
  [/\bmosque\b|\bmasjid\b/gi, 'المَسْجِدُ'],
  [/\bharamain\b/gi, 'الحَرَمَيْنِ'],
  [/\bmakkah\b|\bmekke\b|\bmecca\b/gi, 'مَكَّةُ المُكَرَّمَةُ'],
  [/\bmadinah\b|\bmedina\b/gi, 'المَدِينَةُ المُنَوَّرَةُ'],
  [/\bcairo\b/gi, 'القَاهِرَةُ'],
  [/\begypt(?:ian)?\b/gi, 'مِصْرُ'],
  [/\bsaudi(?:\s+arabia)?\b/gi, 'السُّعُودِيَّةُ'],
  [/\bkuwait\b/gi, 'الكُوَيْتُ'],
  [/\bqatar\b/gi, 'قَطَرُ'],
  [/\buae\b|\bemirates\b/gi, 'الإِمَارَاتُ'],
  [/\bbahrain\b/gi, 'البَحْرَيْنُ'],
  [/\blebanon\b/gi, 'لُبْنَانُ'],
  [/\boman\b/gi, 'عُمَان'],
  [/\bsharjah\b/gi, 'الشَّارِقَةُ'],
  [/\bnablus\b/gi, 'نَابْلُسُ'],
  [/\bbenghazi\b/gi, 'بَنْغَازِي'],
  [/\btripoli\b/gi, 'طَرَابُلُسُ'],
  [/\balgeria\b/gi, 'الجَزَائِرُ'],
  [/\bmorocco\b/gi, 'المَغْرِبُ'],
  [/\btunisia\b/gi, 'تُونُسُ'],
  [/\bjordan\b/gi, 'الأُرْدُنُّ'],
  [/\bpalestine\b/gi, 'فِلَسْطِينُ'],
  [/\bpakistan\b/gi, 'بَاكِسْتَانُ'],
  [/\bmalawi\b/gi, 'مَالَاوِي'],
  [/\blondon\b/gi, 'لَنْدَن'],
  [/\bafrique\b|\bafrica\b/gi, 'أَفْرِيقْيَا'],
  [/\bjerusalem\b|\baqsa\b/gi, 'القُدْسُ وَالأَقْصَى'],
  [/\bindonesia(?:n)?\b/gi, 'الإِنْدُونِيسِيَّةُ'],
  [/\bmalaysia(?:n)?\b/gi, 'المَالِيزِيَّةُ'],
  [/\bturkey\b|\bturkish\b/gi, 'التُّرْكِيَّةُ'],
  [/\bsheikh\b|\bshaikh\b|\bshaykh\b/gi, 'الشَّيْخِ'],
  [/\bimam\b/gi, 'الإِمَامِ'],
  [/\bqari\b/gi, 'القَارِئِ'],
  [/\btranslated\s+by\b/gi, 'تَرْجَمَةُ'],
  [/\bby\b/gi, 'بِصَوْتِ'],
  [/\bfrom\b/gi, 'مِنْ'],
  [/\band\b/gi, 'وَ'],

  // Languages for Quran Translations
  [/\balbanian\b/gi, 'الأَلْبَانِيَّةِ'],
  [/\bamazigh\b/gi, 'الأَمَازِيغِيَّةِ'],
  [/\bamharic\b/gi, 'الأَمْهَرِيَّةِ'],
  [/\bassamese\b/gi, 'الآسَامِيَّةِ'],
  [/\bazerbaijani\b/gi, 'الأَذَرْبِيجَانِيَّةِ'],
  [/\bbangla\b|\bbengali\b/gi, 'البَنْغَالِيَّةِ'],
  [/\bbosnian\b/gi, 'البُوسْنِيَّةِ'],
  [/\bchinese\b/gi, 'الصِّينِيَّةِ'],
  [/\bdutch\b/gi, 'الهُولَنْدِيَّةِ'],
  [/\benglish\b/gi, 'الإِنْجِلِيزِيَّةِ'],
  [/\bfarsi\b|\bpersian\b/gi, 'الفَارِسِيَّةِ'],
  [/\bfrench\b|\bfrancais\b/gi, 'الفَرَنْسِيَّةِ'],
  [/\bfulani\b/gi, 'الفُلَانِيَّةِ'],
  [/\bgerman\b/gi, 'الأَلْمَانِيَّةِ'],
  [/\bgreek\b/gi, 'اليُونَانِيَّةِ'],
  [/\bhindi\b/gi, 'الهِنْدِيَّةِ'],
  [/\bhungarian\b/gi, 'المَجَرِيَّةِ'],
  [/\bitaliano\b|\bitalian\b/gi, 'الإِيطَالِيَّةِ'],
  [/\bkannada\b/gi, 'الكَنَّادِيَّةِ'],
  [/\bkashmiri\b/gi, 'الكَشْمِيرِيَّةِ'],
  [/\bkorean\b/gi, 'الكُورِيَّةِ'],
  [/\bkurdish\b/gi, 'الكُرْدِيَّةِ'],
  [/\bmalayalam\b/gi, 'المَلَايَالامِيَّةِ'],
  [/\bmalay\b/gi, 'المَلَايُوِيَّةِ'],
  [/\bmaranao\b/gi, 'المَارَانَاو'],
  [/\boromo\b/gi, 'الأُورُومُو'],
  [/\bpashto\b/gi, 'البَشْتُو'],
  [/\bportuguese\b/gi, 'البُرْتُغَالِيَّةِ'],
  [/\bpunjabi\b/gi, 'البَنْجَابِيَّةِ'],
  [/\bromanian\b/gi, 'الرُّومَانِيَّةِ'],
  [/\brussian\b/gi, 'الرُّوسِيَّةِ'],
  [/\bsinhalese\b/gi, 'السِّنْهَالِيَّةِ'],
  [/\bsomali\b/gi, 'الصُّومَالِيَّةِ'],
  [/\bspanish\b|\bespanol\b/gi, 'الإِسْبَانِيَّةِ'],
  [/\bswahili\b/gi, 'السَّوَاحِيلِيَّةِ'],
  [/\bswedish\b/gi, 'السُّوِيدِيَّةِ'],
  [/\btagalog\b/gi, 'التَّاغَالُوغ'],
  [/\btamazight\b/gi, 'الأَمَازِيغِيَّةِ'],
  [/\btamil\b/gi, 'التَّامِيلِيَّةِ'],
  [/\btelugu\b/gi, 'التِّيلُوغُو'],
  [/\bthai\b/gi, 'التَّايْلَنْدِيَّةِ'],
  [/\burdu\b/gi, 'الأُرْدِيَّةِ'],
  [/\buyghur\b/gi, 'الأُويْغُور'],
  [/\bvietnamese\b/gi, 'الفِيِتْنَامِيَّةِ'],
  [/\byoruba\b/gi, 'اليُورُوبَا'],

  // Renowned Reciters & Scholars (القراء والعلماء)
  [/\babdul\s*-?\s*basit(?:\s+abdul\s*-?\s*samad)?\b|\babdel\s*basset\b/gi, 'عبد الباسط عبد الصمد'],
  [/\bmahmoud\s+khalil\s+al[-\s]?hus+ar[iy]\b|\bhus+ar[iy]\b/gi, 'محمود خليل الحصري'],
  [/\bmuhammad\s+siddiq\s+al[-\s]?minshaw[iy]\b|\bminshaw[iy]\b|\bmenshawi\b/gi, 'محمد صديق المنشاوي'],
  [/\bmustafa\s+ismail\b/gi, 'مصطفى إسماعيل'],
  [/\bmishar[yi]\s+(?:rashid\s+)?al[-\s]?[ai]fas[iy]\b|\bal[-\s]?[ai]fas[iy]\b|\bafasy\b/gi, 'مشاري راشد العفاسي'],
  [/\babdul\s*rahman\s+al[-\s]?sudais\b|\babdurrahman\s+al[-\s]?sudais\b|\bsudais\b|\bsoudais\b/gi, 'عبد الرحمن السديس'],
  [/\bsaud\s+al[-\s]?shuraim\b|\bshuraim\b|\bshuraym\b/gi, 'سعود الشريم'],
  [/\byasser\s+al[-\s]?dosari\b|\bdosari\b|\bdossari\b/gi, 'ياسر الدوسري'],
  [/\bibrahim\s+al[-\s]?dusari\b/gi, 'إبراهيم الدوسري'],
  [/\bmaher\s+(?:al[-\s]?)?mu'?aiqly\b|\bmaher\s+(?:al[-\s]?)?mueaqly\b|\bmu'?aiqly\b|\bmoaiqly\b/gi, 'ماهر المعيقلي'],
  [/\bahm[ae]d\s+(?:bin\s+ali\s+)?al[-\s]?'?ajm[iy]\b|\bal[-\s]?'?ajm[iy]\b/gi, 'أحمد بن علي العجمي'],
  [/\bsa'?d\s+al[-\s]?gham[iy]di\b|\bgham[iy]di\b/gi, 'سعد الغامدي'],
  [/\babu\s+bakr\s+al[-\s]?shatri\b|\bshatri\b|\bshatree\b/gi, 'أبو بكر الشاطري'],
  [/\bali\s+(?:al[-\s]?|l[-\s]?)?hudhaif[iy]\b|\bal[-\s]?huthaif[iy]\b|\bhudhaif[iy]\b|\bhuzaify\b/gi, 'علي الحذيفي'],
  [/\bmahmou?d\s+ali\s+al[-\s]?banna\b|\bbanna\b/gi, 'محمود علي البنا'],
  [/\bmohamm[ae]d\s+(?:mahmoud\s+)?al[-\s]?tablaw[iy]\b|\btablaw[iy]\b/gi, 'محمد محمود الطبلاوي'],
  [/\babdullah\s+(?:awad\s+)?al[-\s]?juhan[iy]\b|\bjuhan[iy]\b/gi, 'عبد الله عواد الجهني'],
  [/\babdullah\s+ali\s+jabir\b|\bali\s+jaber\b/gi, 'عبد الله علي جابر'],
  [/\babdullah\s+basfar\b|\bbasfar\b/gi, 'عبد الله بصفر'],
  [/\babdullah\s+khayat\b/gi, 'عبد الله خياط'],
  [/\babdul\s*-?\s*mohsin\s+al[-\s]?qasim\b/gi, 'عبد المحسن القاسم'],
  [/\babdul\s*-?\s*aziz\s+al[-\s]?ahmad\b/gi, 'عبد العزيز الأحمد'],
  [/\babdulaziz\s+az[-\s]?zahrani\b/gi, 'عبد العزيز الزهراني'],
  [/\babdulbari\s+al[-\s]?thubayti\b/gi, 'عبد الباري الثبيتي'],
  [/\babdul\s*-?\s*rahman\s+al[-\s]?usi\b/gi, 'عبد الرحمن العوسي'],
  [/\babd(?:u|e)?l[-\s]?rashid\s+(?:al[-\s]?)?sufi\b/gi, 'عبد الرشيد صوفي'],
  [/\bnasser\s+al[-\s]?qatam[iy]\b|\bqatam[iy]\b/gi, 'ناصر القطامي'],
  [/\bmuhammad\s+jibr[ei]{2}l\b|\bjibr[ei]{2}l\b|\bjibril\b/gi, 'محمد جبريل'],
  [/\bmuhammad\s+al[-\s]?luhaidan\b|\bluhaidan\b/gi, 'محمد اللحيدان'],
  [/\bibrahim\s+al[-\s]?akhdar\b|\bakhdar\b/gi, 'إبراهيم الأخضر'],
  [/\bm[ou]hamm[ae]d\s+ayy?ub\b|\bayy?ub\b/gi, 'محمد أيوب'],
  [/\bhani\s+(?:ar|al)[-\s]?rifa'?i\b|\bal[-\s]?rifa'?i\b/gi, 'هاني الرفاعي'],
  [/\bfar[ei]s\s+'?abbad\b/gi, 'فارس عباد'],
  [/\bidris\s+abkar\b/gi, 'إدريس أبكر'],
  [/\bbandar\s+balilah?\b|\bbalilah?\b/gi, 'بندر بليلة'],
  [/\bmansoor\s+al[-\s]?salmi\b/gi, 'منصور السالمي'],
  [/\bislam\s+sobhi\b/gi, 'إسلام صبحي'],
  [/\bhazaa\s+al[-\s]?balushi\b/gi, 'هزاع البلوشي'],
  [/\bkhalid\s+al[-\s]?jal[ei]l\b/gi, 'خالد الجليل'],
  [/\bkhalid\s+al[-\s]?qahtani\b/gi, 'خالد القحطاني'],
  [/\bkhalifah\s+al[-\s]?tunaiji\b/gi, 'خليفة الطنيجي'],
  [/\bemad\s+zuhair\s+hafez\b/gi, 'عماد زهير حافظ'],
  [/\bfahd\s+al[-\s]?kandari\b/gi, 'فهد الكندري'],
  [/\bjaza\s+al[-\s]?suweilih\b/gi, 'جزاع الصويلح'],
  [/\btawfiq\s+al[-\s]?saigh\b/gi, 'توفيق الصايغ'],
  [/\bwadi\s+al[-\s]?yamani\b/gi, 'وديع اليمني'],
  [/\bzaki\s+daghistani\b/gi, 'زكي داغستاني'],
  [/\bshaya\s+al[-\s]?tamimi\b/gi, 'شايع التميمي'],
  [/\bosama\s+bin\s+mohammed\s+abu\s+zaid\b/gi, 'أسامة بن محمد أبو زيد'],
  [/\bal[-\s]?fatih\s+muhammad\s+zubayr\b/gi, 'الفاتح محمد الزبير'],
  [/\bmuf(?:t)?ah\s+(?:muhammad\s+)?al[-\s]?saltani\b|\bal[-\s]?sultani\b/gi, 'مفتاح محمد السلطني'],
  [/\bal[-\s]?dukali\s+muhammad\s+al[-\s]?alim\b/gi, 'الدوكالي محمد العالم'],
  [/\bahmad\s+khidr\s+al[-\s]?tarabulsi\b/gi, 'أحمد خضر الطرابلسي'],
  [/\byasir\s+al[-\s]?mazrui\b/gi, 'ياسر المزروعي'],
  [/\bmuhammad\s+al[-\s]?tayyib\s+himdan\b/gi, 'محمد الطيب حمدان'],
  [/\bmustafa\s+gharbi\b/gi, 'مصطفى غربي'],
  [/\bumar\s+al[-\s]?qazabri\b/gi, 'عمر القزابري'],
  [/\byasin\s+al[-\s]?jazairi\b/gi, 'ياسين الجزائري'],
  [/\balkouchi\b/gi, 'العيون الكوشي'],
  [/\bsalah\s+bou?khater\b/gi, 'صلاح بوخاطر'],

  // Generic Broadcast Suffixes / Religious Terms
  [/\bchannel\b/gi, 'قناة'],
  [/\bstation\b/gi, 'محطة'],
  [/\bbroadcast\b/gi, 'بث'],
  [/\bstream(?:ing)?\b/gi, 'بث'],
  [/\blive\b|\bdirect\b/gi, 'مباشر'],
  [/\bonline\b/gi, 'مباشر'],
  [/\bradio\b|\bradyo\b/gi, 'إذاعة'],
  [/\bfm\b/gi, 'إف إم'],
  [/\bam\b/gi, 'إيه إم'],
  [/\bramadh?an\b/gi, 'رمضان'],
  [/\brodja\b/gi, 'روجا'],
  [/\bhidayah\b/gi, 'الهداية'],
  [/\bnoor\b|\bnur\b/gi, 'النور'],
  [/\bsalam\b|\bsalaammedia\b/gi, 'السلام'],
  [/\bdarusalam\b/gi, 'دار السلام'],
  [/\baltawhid\b/gi, 'التوحيد'],
  [/\bbarakah\b|\bbaraka\b/gi, 'البركة'],
  [/\brahmah\b|\brahma\b/gi, 'الرحمة'],
  [/\bhuda\b/gi, 'الهدى'],
  [/\biman\b|\bimaan\b/gi, 'الإيمان'],
  [/\bsirat\b/gi, 'الصراط'],
  [/\bfajr\b/gi, 'الفجر'],
  [/\byaqeen\b/gi, 'اليقين'],
  [/\bribat\b/gi, 'الرباط'],
  [/\bnasheed\b/gi, 'الأناشيد الإسلامية'],
  [/\ballahu\s+akbar\b/gi, 'الله أكبر'],
  [/\bsadaquran\b/gi, 'صدى القرآن'],
  [/\bchifa\b/gi, 'الشفاء'],
  [/\bal\s+bayane\b/gi, 'البيان'],
  [/\bpeace\b/gi, 'السلام'],
  [/\bworld\b/gi, 'العالمية'],
  [/\bin\b/gi, 'في'],
  [/\bto\b/gi, 'إلى'],
  [/\bof\b/gi, ''],
  [/\bwith\b/gi, 'مع'],
  [/\bthe\b/gi, ''],
];

const AR_TO_EN_PHRASES: Array<[string, string]> = [
  ['اذاعه القران الكريم من القاهره', 'Holy Quran Radio Cairo'],
  ['اذاعه القران الكريم', 'Holy Quran Radio'],
  ['اذاعه القران', 'Quran Radio'],
  ['القران الكريم', 'Holy Quran'],
  ['القران', 'Quran'],
  ['رياض الصالحين', 'Riyad As-Salihin'],
  ['تفسير غريب القران', 'Tafsir Gharib Al-Quran'],
  ['الشمائل المحمديه', "Al-Shama'il Al-Muhammadiyyah"],
  ['الرحيق المختوم', 'Ar-Raheeq Al-Makhtum'],
  ['الاربعون النوويه', 'An-Nawawi 40 Hadith'],
  ['الادب المفرد', 'Al-Adab Al-Mufrad'],
  ['سنن ابي داود', 'Sunan Abu Dawud'],
  ['سنن ابو داود', 'Sunan Abu Dawud'],
  ['سنن الترمذي', 'Sunan at-Tirmidhi'],
  ['جامع الترمذي', "Jami' at-Tirmidhi"],
  ['سنن النسائي', "Sunan an-Nasa'i"],
  ['سنن ابن ماجه', 'Sunan Ibn Majah'],
  ['سنن الدارمي', 'Sunan ad-Darimi'],
  ['مسند احمد', 'Musnad Ahmad'],
  ['موطا الامام مالك', 'Muwatta Imam Malik'],
  ['صحيح البخاري', 'Sahih Al-Bukhari'],
  ['صحيح مسلم', 'Sahih Muslim'],
  ['تلاوات خاشعه', 'Reverent Recitations'],
  ['تلاوات نادره', 'Rare Recitations'],
  ['تلاوات قصيره', 'Short Recitations'],
  ['تلاوات قرانيه', 'Quran Recitations'],
  ['تلاوات', 'Recitations'],
  ['تلاوه', 'Recitation'],
  ['المصحف المرتل', 'Murattal Mushaf'],
  ['المصحف المجود', 'Mujawwad Mushaf'],
  ['المصحف المعلم', 'Muallim Mushaf'],
  ['مرتل', 'Murattal'],
  ['مجود', 'Mujawwad'],
  ['بروايه حفص عن عاصم', 'Hafs an Asim Narration'],
  ['حفص عن عاصم', 'Hafs an Asim'],
  ['ورش عن نافع', "Warsh an Nafi'"],
  ['قالون عن نافع', "Qalun an Nafi'"],
  ['السنه النبويه', 'Prophetic Sunnah'],
  ['الرقيه الشرعيه', 'Al-Ruqyah Al-Shariyah'],
  ['ترجمه معاني القران', 'Quran Meanings Translation'],
  ['تفسير القران الكريم', 'Holy Quran Tafsir'],
  ['تفسير القران', 'Quran Tafsir'],
  ['تفسير', 'Tafsir'],
  ['اذكار الصباح والمساء', 'Morning & Evening Adhkar'],
  ['اذكار الصباح', 'Morning Adhkar'],
  ['اذكار المساء', 'Evening Adhkar'],
  ['اذكار', 'Adhkar'],
  ['السيره النبويه', 'Prophetic Biography'],
  ['الحديث النبوي', 'Prophetic Hadith'],
  ['فتاوي', 'Fatwas'],
  ['فقه', 'Islamic Fiqh'],
  ['مكه المكرمه', 'Makkah'],
  ['المدينه المنوره', 'Madinah'],
  ['الحرم المكي', 'Al-Masjid Al-Haram'],
  ['الحرم المدني', 'Al-Masjid An-Nabawi'],
  ['الحرمين', 'Al-Haramain'],
  ['القاهره', 'Cairo'],
  ['السعوديه', 'Saudi Arabia'],
  ['مصر', 'Egypt'],
  ['الكويت', 'Kuwait'],
  ['الجزائر', 'Algeria'],
  ['المغرب', 'Morocco'],
  ['صنعاء', "Sana'a"],
  ['ترتيل القران الكريم', 'Quran Tartil'],
  ['ترتيل', 'Tartil'],
  ['اذاعه', 'Radio'],
  ['راديو', 'Radio'],
  ['محطه', 'Station'],
  ['قناه', 'Channel'],
  ['صوت', 'Voice of'],
  ['نور', 'Noor'],
  ['الرحمه', 'Al-Rahmah'],
  ['الهدي', 'Al-Huda'],
  ['الايمان', 'Al-Iman'],
  ['الشيخ', 'Sheikh'],
  ['الدكتور', 'Dr.'],
  ['الامام', 'Imam'],
  ['القارئ', 'Reciter'],
  ['مباشر', 'Live'],
  ['سوره', 'Surah'],
  // Renowned reciters
  ['عبد الباسط عبد الصمد', 'Abdulbasit Abdulsamad'],
  ['عبدالباسط عبدالصمد', 'Abdulbasit Abdulsamad'],
  ['عبد الباسط', 'Abdulbasit'],
  ['عبدالباسط', 'Abdulbasit'],
  ['محمود خليل الحصري', 'Mahmoud Khalil Al-Hussary'],
  ['الحصري', 'Al-Hussary'],
  ['محمد صديق المنشاوي', 'Muhammad Siddiq Al-Minshawi'],
  ['المنشاوي', 'Al-Minshawi'],
  ['مصطفي اسماعيل', 'Mustafa Ismail'],
  ['مشاري راشد العفاسي', 'Mishary Rashid Alafasy'],
  ['مشاري العفاسي', 'Mishary Alafasy'],
  ['العفاسي', 'Alafasy'],
  ['عبد الرحمن السديس', 'Abdulrahman Al-Sudais'],
  ['عبدالرحمن السديس', 'Abdulrahman Al-Sudais'],
  ['السديس', 'Al-Sudais'],
  ['سعود الشريم', 'Saud Al-Shuraim'],
  ['الشريم', 'Al-Shuraim'],
  ['ياسر الدوسري', 'Yasser Al-Dosari'],
  ['الدوسري', 'Al-Dosari'],
  ['ماهر المعيقلي', 'Maher Al-Muaiqly'],
  ['المعيقلي', 'Al-Muaiqly'],
  ['احمد بن علي العجمي', 'Ahmed Al-Ajmi'],
  ['احمد العجمي', 'Ahmed Al-Ajmi'],
  ['العجمي', 'Al-Ajmi'],
  ['سعد الغامدي', 'Saad Al-Ghamdi'],
  ['الغامدي', 'Al-Ghamdi'],
  ['ابو بكر الشاطري', 'Abu Bakr Al-Shatri'],
  ['الشاطري', 'Al-Shatri'],
  ['علي الحذيفي', 'Ali Al-Hudhaify'],
  ['الحذيفي', 'Al-Hudhaify'],
  ['محمود علي البنا', 'Mahmoud Ali Al-Banna'],
  ['البنا', 'Al-Banna'],
  ['محمد محمود الطبلاوي', 'Muhammad Al-Tablawi'],
  ['الطبلاوي', 'Al-Tablawi'],
  ['عبد الله عواد الجهني', 'Abdullah Al-Juhany'],
  ['الجهني', 'Al-Juhany'],
  ['ناصر القطامي', 'Nasser Al-Qatami'],
  ['القطامي', 'Al-Qatami'],
  ['محمد جبريل', 'Muhammad Jibreel'],
  ['محمد اللحيدان', 'Muhammad Al-Luhaidan'],
  ['عبد الله بصفر', 'Abdullah Basfar'],
  ['بصفر', 'Basfar'],
  ['ابراهيم الاخضر', 'Ibrahim Al-Akhdar'],
  ['محمد ايوب', 'Muhammad Ayyub'],
  ['هاني الرفاعي', 'Hani Al-Rifai'],
  ['فارس عباد', 'Fares Abbad'],
  ['ادريس ابكر', 'Idris Abkar'],
  ['بندر بليله', 'Bandar Balilah'],
  ['منصور السالمي', 'Mansoor Al-Salmi'],
  ['اسلام صبحي', 'Islam Sobhi'],
  ['هزاع البلوشي', 'Hazaa Al-Balushi'],
  ['خالد الجليل', 'Khalid Al-Jaleel'],
  ['صلاح بو خاطر', 'Salah Bukhatir'],
  ['توفيق الصايغ', 'Tawfeeq As-Sayegh'],
  ['عبد الله خياط', 'Abdullah Khayat'],
  ['علي جابر', 'Ali Jaber'],
];

const SURAH_AR_TO_EN: Array<[string, string]> = QURAN_SURAHS.map(
  (s): [string, string] => [normalizeAr(s.nameAr), s.nameEn]
).sort((a, b) => b[0].length - a[0].length);

const LATIN_DIGRAPH_TO_AR: Array<[string, string]> = [
  ['sh', 'ش'],
  ['ch', 'تش'],
  ['th', 'ث'],
  ['kh', 'خ'],
  ['gh', 'غ'],
  ['dh', 'ذ'],
  ['ph', 'ف'],
  ['zh', 'ز'],
  ['oo', 'و'],
  ['ou', 'و'],
  ['ee', 'ي'],
  ['ea', 'ي'],
  ['ai', 'اي'],
  ['ay', 'اي'],
  ['aw', 'او'],
  ['qu', 'ك'],
];

const LATIN_CHAR_TO_AR: Record<string, string> = {
  a: 'ا',
  b: 'ب',
  c: 'ك',
  d: 'د',
  e: 'ي',
  f: 'ف',
  g: 'ج',
  h: 'ه',
  i: 'ي',
  j: 'ج',
  k: 'ك',
  l: 'ل',
  m: 'م',
  n: 'ن',
  o: 'و',
  p: 'ب',
  q: 'ق',
  r: 'ر',
  s: 'س',
  t: 'ت',
  u: 'و',
  v: 'ف',
  w: 'و',
  x: 'كس',
  y: 'ي',
  z: 'ز',
};

function transliterateLatinWordToArabic(word: string): string {
  const lower = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!lower) return '';
  let result = '';
  let i = 0;
  while (i < lower.length) {
    const pair = lower.slice(i, i + 2);
    const digraph = LATIN_DIGRAPH_TO_AR.find(([k]) => k === pair);
    if (digraph) {
      result += digraph[1];
      i += 2;
      continue;
    }
    const ch = lower[i];
    if ((ch === 'e' || ch === 'i' || ch === 'o') && i === 0) {
      result += ch === 'o' ? 'أو' : 'إي';
    } else if (ch === 'a' && i === 0) {
      result += 'أ';
    } else if (ch === 'u' && i === 0) {
      result += 'أو';
    } else if ((ch === 'e' || ch === 'i') && i === lower.length - 1) {
      result += 'ي';
    } else if (ch === 'e' && i > 0 && i < lower.length - 1) {
      // omit silent internal e
    } else {
      result += LATIN_CHAR_TO_AR[ch] ?? '';
    }
    i += 1;
  }
  return result || word;
}

const AR_CHAR_TO_LATIN: Record<string, string> = {
  ا: 'a',
  أ: 'a',
  إ: 'i',
  آ: 'a',
  ٱ: 'a',
  ب: 'b',
  ت: 't',
  ث: 'th',
  ج: 'j',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'dh',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 'sh',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'z',
  ع: 'a',
  غ: 'gh',
  ف: 'f',
  ق: 'q',
  ك: 'k',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  ة: 'ah',
  و: 'w',
  ؤ: 'u',
  ي: 'y',
  ئ: 'i',
  ى: 'a',
  ء: '',
};

function transliterateArabicWordToLatin(word: string): string {
  const clean = word.replace(/[\u064B-\u065F\u0670]/g, '');
  let out = '';
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (i === 0 && clean.startsWith('ال') && clean.length > 2) {
      out += 'Al-';
      i = 1;
      continue;
    }
    out += AR_CHAR_TO_LATIN[ch] ?? '';
  }
  if (!out) return '';
  if (out.startsWith('Al-') && out.length > 3) {
    return 'Al-' + out.charAt(3).toUpperCase() + out.slice(4);
  }
  return out.charAt(0).toUpperCase() + out.slice(1);
}

function cleanDisplayPunctuation(value: string): string {
  return value
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/[*۞•·~_]+/g, ' ')
    .replace(/\s+-(?=[\u0600-\u06FF])/g, ' — ')
    .replace(/^[\s\-–—|/:.'’`]+|[\s\-–—|/:.'’`]+$/g, '')
    .replace(/\s*[-–—]\s*[-–—]+\s*/g, ' - ')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function toArabicStationName(raw: string): string {
  let out = precleanRawLatin(raw);
  if (!out) return '';
  out = out
    .replace(/محمد\s+سيدديق\s+أل[-\s]?محمد\s+صديق\s+المنشاوي/g, 'محمد صديق المنشاوي')
    .replace(/محمد\s+سيدديق\s+محمد\s+صديق\s+المنشاوي/g, 'محمد صديق المنشاوي')
    .replace(/محمد\s+سديق\s+المنشاوي/g, 'محمد صديق المنشاوي');

  // Translate any Latin Surah name tokens first
  for (const surah of QURAN_SURAHS) {
    const escaped = surah.nameEn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\bsurah\\s+${escaped}\\b`, 'gi'), `سُورَةُ ${surah.nameAr}`);
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), surah.nameAr);
  }

  for (const [pattern, replacement] of EN_TO_AR_PHRASES) {
    if (typeof replacement === 'string') {
      out = out.replace(pattern, replacement);
    } else {
      out = out.replace(pattern, replacement);
    }
  }

  // Tidy Arabic spacing after phrase replacement (e.g. "بِصَوْتِ الشَّيْخِ" or duplicate spaces)
  out = out
    .replace(/\bبِصَوْتِ\s+بِصَوْتِ\b/g, 'بِصَوْتِ')
    .replace(/\bالشَّيْخِ\s+الشَّيْخِ\b/g, 'الشَّيْخِ')
    .replace(LATIN_WORD_RE, (word) => transliterateLatinWordToArabic(word));

  return cleanDisplayPunctuation(out) || raw.trim();
}

export function toEnglishStationName(raw: string): string {
  const cleaned = precleanRawLatin(raw);
  if (!ARABIC_CHAR_RE.test(cleaned)) {
    return cleanDisplayPunctuation(cleaned) || raw.trim();
  }

  let out = cleaned
    .replace(/محمد\s+سيدديق\s+أل[-\s]?محمد\s+صديق\s+المنشاوي/g, 'محمد صديق المنشاوي')
    .replace(/محمد\s+سيدديق\s+محمد\s+صديق\s+المنشاوي/g, 'محمد صديق المنشاوي')
    .replace(/محمد\s+سديق\s+المنشاوي/g, 'محمد صديق المنشاوي')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/([()])/g, ' $1 ');

  for (const [rawPhrase, en] of AR_TO_EN_PHRASES) {
    const arNorm = normalizeAr(rawPhrase);
    const tokens = out.split(/\s+/);
    const phraseTokens = arNorm.split(/\s+/);
    for (let i = 0; i <= tokens.length - phraseTokens.length; i++) {
      const sliceNorm = tokens
        .slice(i, i + phraseTokens.length)
        .map((t) => normalizeAr(t))
        .join(' ');
      if (sliceNorm === arNorm) {
        tokens.splice(i, phraseTokens.length, en);
        i = -1;
        out = tokens.join(' ');
        break;
      }
    }
  }

  for (const [surahNorm, surahEn] of SURAH_AR_TO_EN) {
    if (!ARABIC_CHAR_RE.test(out)) break;
    const words = out.split(/\s+/);
    let changed = false;
    for (let i = 0; i < words.length; i++) {
      if (normalizeAr(words[i]) === surahNorm) {
        words[i] = surahEn;
        changed = true;
      }
    }
    if (changed) out = words.join(' ');
  }

  out = out.replace(ARABIC_WORD_RE, (word) => transliterateArabicWordToLatin(word));

  return cleanDisplayPunctuation(out) || raw.trim();
}

/**
 * Extracts explicit inline bilingual parts from strings such as:
 * - "OmniRadio - Sheikh Abdulbasit Abdulsamad (الشيخ عبد الباسط عبد الصمد)"
 * - "Quran Radio راديو القرآن - Yasser AlDosari - ياسر الدوسري"
 * - "إذاعة القرآن الكريم - Holy Quran Radio"
 */
function extractInlineBilingual(text: string): { arPart: string | null; enPart: string | null } {
  const precleaned = precleanRawLatin(text);

  // Case 1: Arabic translation inside trailing parentheses: "English Label (Arabic Translation)"
  const parenMatch = precleaned.match(/^([^(]*?[A-Za-z][^()]*)\(([\u0600-\u06FF].*)\)\s*$/);
  if (parenMatch) {
    const enCandidate = cleanDisplayPunctuation(parenMatch[1]);
    const arCandidate = cleanDisplayPunctuation(parenMatch[2]);
    if (
      enCandidate &&
      arCandidate &&
      ARABIC_CHAR_RE.test(arCandidate) &&
      !/[A-Za-z]/.test(arCandidate)
    ) {
      return { arPart: arCandidate, enPart: enCandidate };
    }
  }

  // Case 2: Mixed Arabic & Latin in hyphenated parts or side-by-side runs
  if (ARABIC_CHAR_RE.test(precleaned) && /[A-Za-z]/.test(precleaned)) {
    const segments = precleaned
      .split(/(?:\s+[-–—|/]+\s+|\s*[|/]\s*)/)
      .map((p) => p.trim())
      .filter(Boolean);

    const arTokens: string[] = [];
    const enTokens: string[] = [];

    for (const seg of segments) {
      const hasAr = ARABIC_CHAR_RE.test(seg);
      const hasEn = /[A-Za-z]/.test(seg);
      if (hasAr && !hasEn) {
        arTokens.push(seg);
      } else if (hasEn && !hasAr) {
        enTokens.push(seg);
      } else if (hasAr && hasEn) {
        const arOnly = cleanDisplayPunctuation(
          seg.replace(/[A-Za-z][A-Za-z0-9'’.-]*(?:\s+[A-Za-z0-9'’.-]+)*/g, ' ')
        );
        const enOnly = cleanDisplayPunctuation(
          seg.replace(/[\u0600-\u06FF]+(?:\s+[\u0600-\u06FF]+)*/g, ' ')
        );
        if (arOnly) arTokens.push(arOnly);
        if (enOnly) enTokens.push(enOnly);
      }
    }

    if (arTokens.length > 0 && enTokens.length > 0) {
      return {
        arPart: cleanDisplayPunctuation(arTokens.join(' - ')),
        enPart: cleanDisplayPunctuation(enTokens.join(' - ')),
      };
    }
  }

  return { arPart: null, enPart: null };
}

/**
 * Ensures station names appear purely in Arabic when language='ar' and in English
 * when language='en', even when sourced from single-language directories.
 */
export function localizeStationPair(
  rawNameAr: string,
  rawNameEn: string
): { nameAr: string; nameEn: string } {
  let baseAr = cleanDisplayPunctuation(rawNameAr);
  let baseEn = cleanDisplayPunctuation(rawNameEn);

  const inlineFromAr = extractInlineBilingual(baseAr);
  if (!baseEn || baseEn === baseAr) {
    if (inlineFromAr.arPart && inlineFromAr.enPart) {
      baseAr = inlineFromAr.arPart;
      baseEn = inlineFromAr.enPart;
    }
  } else {
    if (inlineFromAr.arPart) baseAr = inlineFromAr.arPart;
    const inlineFromEn = extractInlineBilingual(baseEn);
    if (inlineFromEn.enPart) baseEn = inlineFromEn.enPart;
  }

  const correctedBaseAr = baseAr
    .replace(/محمد\s+سيدديق\s+أل[-\s]?محمد\s+صديق\s+المنشاوي/g, 'محمد صديق المنشاوي')
    .replace(/محمد\s+سيدديق\s+محمد\s+صديق\s+المنشاوي/g, 'محمد صديق المنشاوي')
    .replace(/محمد\s+سديق\s+المنشاوي/g, 'محمد صديق المنشاوي');

  const finalAr =
    /[A-Za-z]/.test(correctedBaseAr) || !ARABIC_CHAR_RE.test(correctedBaseAr)
      ? toArabicStationName(correctedBaseAr || baseEn)
      : correctedBaseAr;

  const finalEn =
    ARABIC_CHAR_RE.test(baseEn) || !baseEn
      ? toEnglishStationName(baseEn || baseAr)
      : cleanDisplayPunctuation(precleanRawLatin(baseEn));

  return {
    nameAr: finalAr || rawNameAr,
    nameEn: finalEn || rawNameEn,
  };
}
