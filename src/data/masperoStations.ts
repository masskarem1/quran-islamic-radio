import type { Station } from '../types/radio';

export const MASPERO_STATIONS: Station[] = [
  {
    id: 'maspero-7',
    masperoId: 7,
    nameAr: 'إذاعة القرآن الكريم من القاهرة',
    nameEn: 'Holy Quran Radio Cairo',
    descriptionAr:
      'تلاوات مباركة لكبار القراء المصريين وبرامج دينية وتفسير على مدار اليوم — بث صوتي مباشر.',
    descriptionEn:
      'Continuous Quran recitations by renowned Egyptian reciters and religious commentary — live audio stream.',
    category: 'quran',
    streamType: 'audio',
    streamUrl: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
    masperoUrl: 'https://www.maspero.eg/stream/7',
    logoUrl: 'https://www.maspero.eg/images/live_channels_logos/1667483755.jpg',
    country: 'EG',
    bitrate: 64,
    source: 'maspero',
  },
  {
    id: 'eg-hussary',
    nameAr: 'إذاعة الشيخ محمود خليل الحصري',
    nameEn: 'Sheikh Al-Hussary Quran',
    descriptionAr:
      'تلاوات مرتلة خاشعة بصوت فضيلة الشيخ محمود خليل الحصري برواية حفص.',
    descriptionEn:
      'Continuous Quran recitation by Sheikh Mahmoud Khalil Al-Hussary.',
    category: 'quran',
    streamType: 'audio',
    streamUrl: 'https://qurango.net/radio/mahmoud_khalil_alhussary',
    country: 'EG',
    bitrate: 128,
    source: 'egypt',
  },
  {
    id: 'eg-mustafa',
    nameAr: 'إذاعة الشيخ مصطفى إسماعيل',
    nameEn: 'Sheikh Mustafa Ismail Quran',
    descriptionAr:
      'تلاوات نادرة ومجودة بصوت القارئ المصري الكبير الشيخ مصطفى إسماعيل.',
    descriptionEn:
      'Classic Egyptian Quran recitations by Sheikh Mustafa Ismail.',
    category: 'quran',
    streamType: 'audio',
    streamUrl: 'https://qurango.net/radio/mustafa_ismail',
    country: 'EG',
    bitrate: 128,
    source: 'egypt',
  },
  {
    id: 'adhkar-salawat-100',
    nameAr: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ (100 مرة)',
    nameEn: 'Salawat Upon Prophet Muhammad (100x)',
    descriptionAr:
      'الصلاة على النبي ﷺ مائة مرة بصوت خطاب — تسجيل صوتي عبر SoundCloud',
    descriptionEn:
      'Sending blessings upon the Prophet (PBUH) 100 times by Khattab — SoundCloud audio',
    category: 'adhkar',
    streamType: 'soundcloud',
    streamUrl: 'https://soundcloud.com/tamer-hamowda/100-by-khattab-mp3-193743887',
    logoUrl: 'https://i1.sndcdn.com/artworks-FNbCZvZd8yUdTlfF-NjFCzg-t500x500.jpg',
    bitrate: 128,
    source: 'egypt',
  },
  {
    id: 'sa-sunnah-tv',
    nameAr: 'إذاعة قناة السنة النبوية — المسجد النبوي الشريف',
    nameEn: 'Al-Sunnah Al-Nabawiyah Live — Madinah',
    descriptionAr:
      'بث مباشر على مدار الساعة من المسجد النبوي الشريف — السنة النبوية والأحاديث والأذان.',
    descriptionEn:
      '24/7 live audio broadcast from Al-Masjid an-Nabawi in Madinah — Prophetic Sunnah, Hadith, and Adhan.',
    category: 'islamic',
    streamType: 'hls',
    streamUrl:
      'https://cdn-globecast.akamaized.net/live/eds/saudi_sunnah/hls_roku/saudi_sunnah-avc1_249984=1-mp4a_145600_ara=3.m3u8',
    country: 'SA',
    bitrate: 396,
  },
];

export const DEFAULT_STATION_ID = 'maspero-7';
