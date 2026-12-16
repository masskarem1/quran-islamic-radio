import type { Language } from '../types/radio';
import type { KnowledgeTrackId } from '../utils/competitionEngine';

export interface KnowledgeQuizQuestion {
  id: string;
  track: KnowledgeTrackId;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

interface BilingualQuizEntry {
  id: string;
  track: KnowledgeTrackId;
  questionAr: string;
  questionEn: string;
  optionsAr: [string, string, string, string];
  optionsEn: [string, string, string, string];
  correctIndex: number;
  explanationAr: string;
  explanationEn: string;
}

const CURATED_QUIZ_ENTRIES: BilingualQuizEntry[] = [
  // Track 1: Quran & Recitations (6)
  {
    id: 'q1',
    track: 'quran',
    questionAr: 'ما السورة التي تُسمّى «قلب القرآن» أو عُرفت بأنها تعدل ثلث القرآن في الفضل؟',
    questionEn: 'Which Surah did the Prophet ﷺ describe as equaling one-third of the Quran in reward?',
    optionsAr: ['سورة الإخلاص', 'سورة الفلق', 'سورة الكافرون', 'سورة الملك'],
    optionsEn: ['Surah Al-Ikhlas', 'Surah Al-Falaq', 'Surah Al-Kafirun', 'Surah Al-Mulk'],
    correctIndex: 0,
    explanationAr: 'ثبت في صحيح البخاري ومسلم أن «قل هو الله أحد» تعدل ثلث القرآن لأنها خالصة لتوحيد الله وصفاته.',
    explanationEn: 'Authentic hadiths in Sahih Al-Bukhari and Muslim state that Surah Al-Ikhlas equals one-third of the Quran because it focuses purely on Tawhid.',
  },
  {
    id: 'q2',
    track: 'quran',
    questionAr: 'كم عدد القراءات المتواترة عن أئمة القراء العشرة؟',
    questionEn: 'How many authentic mutawatir canonical Qira’at of the Quran are transmitted?',
    optionsAr: ['سبع قراءات فقط', 'عشر قراءات', 'اثنتا عشرة قراءة', 'خمس قراءات'],
    optionsEn: ['Only 7 Qira’at', '10 Qira’at', '12 Qira’at', '5 Qira’at'],
    correctIndex: 1,
    explanationAr: 'القراءات المتواترة عشر قراءات: السبع التي جمعها ابن مجاهد مضافًا إليها الثلاث المتممة للعشر التي حررها ابن الجزري.',
    explanationEn: 'There are 10 canonical mutawatir Qira’at: the seven compiled by Ibn Mujahid plus the three authenticated by Imam Ibn al-Jazari.',
  },
  {
    id: 'q3',
    track: 'quran',
    questionAr: 'ما أعظم آية في كتاب الله تعالى كما صح في الحديث الشريف؟',
    questionEn: 'Which verse did the Prophet ﷺ affirm as the greatest verse in the Book of Allah?',
    optionsAr: ['آخر آيتين من البقرة', 'آية الدَّين', 'آية الكرسي', 'آية النور'],
    optionsEn: ['Last two verses of Al-Baqarah', 'Verse of Debt', 'Ayat al-Kursi', 'Verse of Light'],
    correctIndex: 2,
    explanationAr: 'في صحيح مسلم سأل النبي ﷺ أبيّ بن كعب أي آية في كتاب الله أعظم؟ قال: الله لا إله إلا هو الحي القيوم (آية الكرسي)، فهنّأه بالعلم.',
    explanationEn: 'In Sahih Muslim, Ubayy ibn Ka’b correctly identified Ayat al-Kursi (2:255) as the greatest verse, and the Prophet ﷺ praised his knowledge.',
  },
  {
    id: 'q4',
    track: 'quran',
    questionAr: 'أي سورة في القرآن الكريم تخلو من البسملة في أولها، وتتكرر البسملة في وسطها؟',
    questionEn: 'Which Surah has no Basmalah at the beginning, while the Basmalah appears inside another Surah?',
    optionsAr: ['الأولى التوبة، والبسملة في النمل', 'الأولى الأنفال، والبسملة في الحج', 'الأولى يس، والبسملة في يوسف', 'الأولى الرعد، والبسملة في طه'],
    optionsEn: ['At-Tawbah omits it; An-Naml includes it in v.30', 'Al-Anfal omits it; Al-Hajj repeats it', 'Ya-Sin omits it; Yusuf repeats it', 'Ar-Ra’d omits it; Ta-Ha repeats it'],
    correctIndex: 0,
    explanationAr: 'تبدأ سورة التوبة دون بسملة، بينما وردت البسملة في آية ﴿إِنَّهُ مِن سُلَيْمَانَ وَإِنَّهُ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ﴾ في سورة النمل.',
    explanationEn: 'Surah At-Tawbah begins without the Basmalah, whereas Surah An-Naml (27:30) contains a full Basmalah in the letter of Sulayman.',
  },
  {
    id: 'q5',
    track: 'quran',
    questionAr: 'كم عدد سور القرآن الكريم التي تضمَّنها المصحف الشريف؟',
    questionEn: 'How many Surahs are in the Noble Quran?',
    optionsAr: ['110 سور', '112 سورة', '114 سورة', '120 سورة'],
    optionsEn: ['110 Surahs', '112 Surahs', '114 Surahs', '120 Surahs'],
    correctIndex: 2,
    explanationAr: 'يتألف المصحف الشريف من 114 سورة؛ أولها الفاتحة وآخرها الناس.',
    explanationEn: 'The Noble Quran consists of 114 Surahs, beginning with Al-Fatihah and concluding with An-Nas.',
  },
  {
    id: 'q6',
    track: 'quran',
    questionAr: 'ما السورة المنجية من عذاب القبر التي يُستحب قراءتها كل ليلة؟',
    questionEn: 'Which Surah is known for interceding and protecting from the punishment of the grave?',
    optionsAr: ['سورة الواقعة', 'سورة الملك', 'سورة الرحمن', 'سورة الدخان'],
    optionsEn: ['Surah Al-Waqi’ah', 'Surah Al-Mulk', 'Surah Ar-Rahman', 'Surah Ad-Dukhan'],
    correctIndex: 1,
    explanationAr: 'صح أن سورة الملك (تبارك الذي بيده الملك) ثلاثون آية شفعت لصاحبها حتى غُفر له وهي المانعة المنجية من عذاب القبر.',
    explanationEn: 'Authentic narrations in the Sunan state that the 30 verses of Surah Al-Mulk intercede until their reciter is forgiven.',
  },

  // Track 2: Tafsir & Tadabbur (6)
  {
    id: 't1',
    track: 'tafsir',
    questionAr: 'ما المقصود بـ «السبع المثاني» في قوله تعالى ﴿وَلَقَدْ آتَيْنَاكَ سَبْعًا مِّنَ الْمَثَانِي﴾؟',
    questionEn: 'What does "As-Sab’ al-Mathani" (the Seven Oft-Repeated Verses) refer to according to the Prophet ﷺ?',
    optionsAr: ['الطوال السبع', 'سورة الفاتحة', 'الحواميم السبع', 'المعوذات'],
    optionsEn: ['The 7 Long Surahs', 'Surah Al-Fatihah', 'The 7 Ha-Mim Surahs', 'Al-Mu’awwidhat'],
    correctIndex: 1,
    explanationAr: 'في صحيح البخاري نصّ النبي ﷺ أن أمّ القرآن (سورة الفاتحة) هي السبع المثاني والقرآن العظيم لأنها سبع آيات تُثنّى في كل ركعة.',
    explanationEn: 'In Sahih Al-Bukhari, the Prophet ﷺ explicitly identified Surah Al-Fatihah as As-Sab’ al-Mathani because its 7 verses are repeated in every prayer.',
  },
  {
    id: 't2',
    track: 'tafsir',
    questionAr: 'في قوله تعالى ﴿وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا﴾، ما المعنى الذي بيّنه السلف للترتيل؟',
    questionEn: 'How did the early scholars explain "Wa rattilil-Qur’ana tartila" (73:4)?',
    optionsAr: ['السرعة في القراءة لإتمام الحزب', 'تجديد المصاحف وطباعتها', 'القراءة بتؤدة وتبيين الحروف مع تدبر المعاني', 'القراءة سرًا في كل وقت'],
    optionsEn: ['Reciting as fast as possible', 'Decorating manuscripts', 'Measured, clear recitation with articulation and reflection', 'Reciting silently at all times'],
    correctIndex: 2,
    explanationAr: 'قال علي بن أبي طالب رضي الله عنه: الترتيل هو تجويد الحروف ومعرفة الوقوف؛ أي القراءة بتمهل ووضوح وتدبر.',
    explanationEn: 'Ali ibn Abi Talib (may Allah be pleased with him) explained Tartil as perfecting pronunciation of letters and knowing proper stops with reflection.',
  },
  {
    id: 't3',
    track: 'tafsir',
    questionAr: 'ما معنى «الكوثر» الذي أعطاه الله نبيّه ﷺ في سورة الكوثر كما صح في الحديث؟',
    questionEn: 'What is "Al-Kawthar" granted to the Prophet ﷺ in Surah Al-Kawthar?',
    optionsAr: ['نهر في الجنة حافتاه من ذهب والخير الكثير', 'مدينة الطائف', 'جبل أحد', 'بئر زمزم'],
    optionsEn: ['A river in Paradise and abundant good', 'The city of Ta’if', 'Mount Uhud', 'The well of Zamzam'],
    correctIndex: 0,
    explanationAr: 'في صحيح مسلم: الكوثر نهر أعطانيه الله في الجنة عليه خير كثير، وقال ابن عباس: هو الخير الكثير الذي أعطاه الله إياه ومنه النهر.',
    explanationEn: 'In Sahih Muslim, the Prophet ﷺ said Al-Kawthar is a river promised to him in Paradise with immense good.',
  },
  {
    id: 't4',
    track: 'tafsir',
    questionAr: 'في تفسير قوله تعالى ﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾، ما المراد بـ «تطمئن»؟',
    questionEn: 'In Surah Ar-Ra’d (13:28), what does "Tatama’innul-qulub" through Allah’s remembrance mean?',
    optionsAr: ['تسكن وتستقر وتزول وحشتها وقلقها', 'تغفل عن العمل', 'تكتفي عن الصلاة', 'تضعف عن السعي'],
    optionsEn: ['Hearts find tranquility, peace, and freedom from anxiety', 'Ignoring daily work', 'Replacing obligatory prayer', 'Withdrawing from responsibility'],
    correctIndex: 0,
    explanationAr: 'تطمئن القلوب أي تسكن وتأنس بذكر الله وتوحيده والقرآن، فيذهب عنها القلق والاضطراب.',
    explanationEn: 'Ibn Kathir and Al-Sa’di explain that hearts find deep serenity and stillness in Allah’s remembrance and the Quran.',
  },
  {
    id: 't5',
    track: 'tafsir',
    questionAr: 'في قوله تعالى ﴿إِنَّ الْإِنسَانَ لَفِي خُسْرٍ * إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ...﴾، ما الأوصاف الأربعة للنجاة؟',
    questionEn: 'In Surah Al-Asr, what are the four qualities of those saved from loss?',
    optionsAr: ['المال، والجاه، والقوة، والنسب', 'الإيمان، والعمل الصالح، والتواصي بالحق، والتواصي بالصبر', 'السفر، والتجارة، والشعر، والخطابة', 'الصوم، والسكوت، والانفراد، والسهر'],
    optionsEn: ['Wealth, status, strength, and lineage', 'Faith, righteous deeds, advising to truth, and advising to patience', 'Travel, commerce, poetry, and rhetoric', 'Isolation, silence, fasting only, and travel'],
    correctIndex: 1,
    explanationAr: 'اجتمعت في سورة العصر أربع ركائز: الإيمان بالله، والعمل الصالح، وتواصي الناس بالحق، وتواصيهم بالصبر على الطاعة وعن المعصية.',
    explanationEn: 'Surah Al-Asr highlights Iman, righteous deeds, mutually advising one another to truth, and mutually advising to steadfast patience.',
  },
  {
    id: 't6',
    track: 'tafsir',
    questionAr: 'في قوله تعالى ﴿وَفِي ذَٰلِكَ فَلْيَتَنَافَسِ الْمُتَنَافِسُونَ﴾ في سورة المطففين، إلى أي شيء يشير اسم الإشارة «ذلك»؟',
    questionEn: 'In Surah Al-Mutaffifin (83:26), what does "In THAT let the competitors compete" refer to?',
    optionsAr: ['زخرف الدنيا والأموال', 'نعيم الجنة والرحيق المختوم ورضوان الله', 'المناصب والمفاخرة بالأنساب', 'المباني والقصور الزائلة'],
    optionsEn: ['Worldly wealth and status', 'The bliss of Paradise, pure nectar, and Allah’s pleasure', 'Tribal prestige', 'Temporary palaces'],
    correctIndex: 1,
    explanationAr: 'جاءت الآية عقب وصف نعيم الأبرار في الجنة وشرابهم من الرحيق المختوم، فأمر الله بالتسابق إلى هذا النعيم الباقي لا إلى حطام الدنيا.',
    explanationEn: 'Coming right after the description of the righteous in Paradise, the verse urges believers to compete in deeds leading to eternal bliss.',
  },

  // Track 3: Hadith & Sunnah (6)
  {
    id: 'h1',
    track: 'hadith',
    questionAr: 'ما أول حديث افتتح به الإمام البخاري كتابه «الجامع الصحيح»؟',
    questionEn: 'Which famous hadith opens Imam Al-Bukhari’s Sahih collection?',
    optionsAr: ['الدين النصيحة', 'إنما الأعمال بالنيات', 'من حسن إسلام المرء تركه ما لا يعنيه', 'بني الإسلام على خمس'],
    optionsEn: ['Religion is sincere advice', 'Actions are judged by intentions', 'Leaving what does not concern one', 'Islam is built on five'],
    correctIndex: 1,
    explanationAr: 'افتتح البخاري صحيحه بحديث عمر بن الخطاب رضي الله عنه: «إنما الأعمال بالنيات، وإنما لكل امرئ ما نوى» تنبيهًا على إخلاص النية في كل علم وعمل.',
    explanationEn: 'Imam Al-Bukhari began his Sahih with "Actions are only by intentions" to remind every reader of sincerity in seeking knowledge and deeds.',
  },
  {
    id: 'h2',
    track: 'hadith',
    questionAr: 'ما معنى قوله ﷺ «خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»؟',
    questionEn: 'What does the hadith "The best of you are those who learn the Quran and teach it" (Al-Bukhari) emphasize?',
    optionsAr: ['أن خير أهل الأرض وأرفعهم قدرًا المشتغلون بالقرآن تعلمًا وتعليمًا وتلاوة وعملًا', 'الاكتفاء بالحفظ دون تدبر', 'القراءة يوم الجمعة فقط', 'الاقتصار على اللغة دون المعنى'],
    optionsEn: ['The excellence of dedicating oneself to learning, practicing, and teaching the Quran', 'Memorizing without reflection', 'Reading on Fridays only', 'Focusing only on calligraphy'],
    correctIndex: 0,
    explanationAr: 'رواه البخاري عن عثمان بن عفان رضي الله عنه، وهو يدل على عظم شرف من يجمع بين التعلّم والعمل والتعليم لكتاب الله.',
    explanationEn: 'Narrated in Sahih Al-Bukhari via Uthman ibn Affan, it highlights the unmatched honor of learning and teaching the Book of Allah.',
  },
  {
    id: 'h3',
    track: 'hadith',
    questionAr: 'في صحيح مسلم: ما ثواب من سلك طريقًا يلتمس فيه علمًا؟',
    questionEn: 'According to Sahih Muslim, what does Allah facilitate for whoever travels a path in search of knowledge?',
    optionsAr: ['تسهيل طريق له إلى الجنة', 'كثرة التجارة حتمًا', 'إسقاط الفرائض عنه', 'طول العمر بلا حساب'],
    optionsEn: ['Allah makes a path to Paradise easy for them', 'Guaranteed worldly wealth', 'Exemption from prayer', 'Immunity from trials'],
    correctIndex: 0,
    explanationAr: 'قال ﷺ في صحيح مسلم: «وَمَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا، سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ»، ويشمل السفر والسماع والحضور بنية صالحة.',
    explanationEn: 'The Prophet ﷺ said in Sahih Muslim: "Whoever follows a path seeking knowledge, Allah makes easy for him thereby a path to Paradise."',
  },
  {
    id: 'h4',
    track: 'hadith',
    questionAr: 'في الحديث الصحيح: ما «الكلمتان الخفيفتان على اللسان، الثقيلتان في الميزان، الحبيبتان إلى الرحمن»؟',
    questionEn: 'What are the two phrases light on the tongue, heavy on the scale, and beloved to Ar-Rahman (Al-Bukhari & Muslim)?',
    optionsAr: ['الله أكبر، لا حول ولا قوة إلا بالله', 'سبحان الله وبحمده، سبحان الله العظيم', 'أستغفر الله، توكلت على الله', 'الحمد لله، حسبنا الله'],
    optionsEn: ['Allahu Akbar, La hawla wa la quwwata illa billah', 'SubhanAllahi wa bihamdihi, SubhanAllahil-Azim', 'Astaghfirullah, Tawakkaltu alallah', 'Alhamdulillah, Hasbunallah'],
    correctIndex: 1,
    explanationAr: 'ختم الإمام البخاري جامعه الصحيح بهذا الحديث العظيم عن أبي هريرة رضي الله عنه: «سبحان الله وبحمده، سبحان الله العظيم».',
    explanationEn: 'Imam Al-Bukhari famously concluded his entire Sahih collection with "SubhanAllahi wa bihamdihi, SubhanAllahil-Azim."',
  },
  {
    id: 'h5',
    track: 'hadith',
    questionAr: 'إذا مات ابن آدم انقطع عمله إلا من ثلاث، ما هي الثلاث التي وردت في صحيح مسلم؟',
    questionEn: 'In Sahih Muslim, which three deeds continue to benefit a person after death?',
    optionsAr: ['صدقة جارية، أو علم يُنتفع به، أو ولد صالح يدعو له', 'بناء القصور، والذهب، والمدح', 'السفر، والشهرة، والألقاب', 'الصور، والقصائد، والميراث فقط'],
    optionsEn: ['Ongoing charity, beneficial knowledge, or a righteous child praying for them', 'Mansions, gold, and praise', 'Fame, titles, and travel', 'Poetry, trophies, and fame'],
    correctIndex: 0,
    explanationAr: 'نص حديث أبي هريرة في صحيح مسلم: «صدقة جارية، أو علم يُنتفع به، أو ولد صالح يدعو له».',
    explanationEn: 'Sahih Muslim records the three ongoing legacies: Sadaqah Jariyah, beneficial knowledge left behind, and a righteous child who prays for them.',
  },
  {
    id: 'h6',
    track: 'hadith',
    questionAr: 'ما خُلق القرآن الذي وصفت به أم المؤمنين عائشة رضي الله عنها النبيَّ ﷺ؟',
    questionEn: 'How did Aishah (may Allah be pleased with her) describe the character of the Prophet ﷺ in Sahih Muslim?',
    optionsAr: ['كان خلقه القرآن', 'كان يحب العزلة التامة', 'كان يغضب لنفسه دائمًا', 'كان قليل الكلام في الخير'],
    optionsEn: ['His character was the Quran', 'He avoided people completely', 'He took personal revenge', 'He rarely taught others'],
    correctIndex: 0,
    explanationAr: 'في صحيح مسلم لما سُئلت عائشة رضي الله عنها عن خلق رسول الله ﷺ قالت: «كان خُلُقُه القرآن»؛ أي يأتمر بأوامره وينتهي بنواهيه.',
    explanationEn: 'When asked in Sahih Muslim about his character, Aishah replied: "His character was the Quran"—embodying its guidance in every action.',
  },

  // Track 4: Seerah, Fiqh & Tazkiyah (6)
  {
    id: 's1',
    track: 'seerah_fiqh',
    questionAr: 'ما أول مسجد أسّسه النبي ﷺ عند قدومه المدينة المنورة في منطقة قباء؟',
    questionEn: 'What was the first mosque established by the Prophet ﷺ upon arriving at Madinah?',
    optionsAr: ['مسجد قباء', 'مسجد القبلتين', 'مسجد الخيف', 'مسجد نمرة'],
    optionsEn: ['Masjid Quba', 'Masjid al-Qiblatayn', 'Masjid al-Khayf', 'Masjid Namirah'],
    correctIndex: 0,
    explanationAr: 'أقام النبي ﷺ في قباء أربعة أيام عند الهجرة وأسس فيها مسجد قباء، وهو المسجد الذي أُسس على التقوى من أول يوم.',
    explanationEn: 'Upon reaching Madinah during the Hijrah, the Prophet ﷺ first established Masjid Quba before proceeding into the city.',
  },
  {
    id: 's2',
    track: 'seerah_fiqh',
    questionAr: 'من هو الصدّيق رفيق النبي ﷺ في غار ثور أثناء الهجرة إلى المدينة؟',
    questionEn: 'Who accompanied the Prophet ﷺ inside the Cave of Thawr during the Hijrah?',
    optionsAr: ['عمر بن الخطاب رضي الله عنه', 'أبو بكر الصديق رضي الله عنه', 'عثمان بن عفان رضي الله عنه', 'بلال بن رباح رضي الله عنه'],
    optionsEn: ['Umar ibn al-Khattab', 'Abu Bakr as-Siddiq', 'Uthman ibn Affan', 'Bilal ibn Rabah'],
    correctIndex: 1,
    explanationAr: 'كان أبو بكر الصديق رضي الله عنه رفيق النبي ﷺ في الغار، وفيه نزل قوله تعالى ﴿إِذْ يَقُولُ لِصَاحِبِهِ لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا﴾.',
    explanationEn: 'Abu Bakr as-Siddiq accompanied the Prophet ﷺ in the Cave of Thawr, referenced in Quran 9:40: "Do not grieve; indeed Allah is with us."',
  },
  {
    id: 's3',
    track: 'seerah_fiqh',
    questionAr: 'في الفقه: أيُّ الحالتين يستوجب «رفع الحدث» بالوضوء أو الغسل لصحة الصلاة؟',
    questionEn: 'In Islamic jurisprudence (Fiqh), what are the two main conditions of ritual purity required for valid Salah?',
    optionsAr: ['طهارة الثوب فقط دون البدن', 'الطهارة من الحدث الأصغر والأكبر وطهارة الثوب والبدن والمكان من النجاسة', 'لبس الثوب الأبيض فقط', 'الوضوء لصلاة الفجر فقط'],
    optionsEn: ['Clean clothes only', 'Freedom from major/minor ritual impurity (Wudu/Ghusl) and physical purity of body, clothes, and place', 'Wearing white clothing only', 'Wudu for Fajr prayer only'],
    correctIndex: 1,
    explanationAr: 'من شروط صحة الصلاة المتفق عليها: الطهارة من الحدث (بالوضوء أو الغسل أو التيمم عند العجز) واجتناب النجاسة في البدن والثوب والمكان.',
    explanationEn: 'Valid prayer requires both ritual purity (Wudu/Ghusl) and freedom from physical impurities on the body, garment, and prayer spot.',
  },
  {
    id: 's4',
    track: 'seerah_fiqh',
    questionAr: 'متى تُشرع «صلاة الاستسقاء» وما أبرز آدابها في السنة؟',
    questionEn: 'What is the ruling on the Qiblah direction and opening Takbirat al-Ihram in obligatory prayer?',
    optionsAr: ['ركنان أساسيان لا تنعقد الصلاة دونهما في حال القدرة', 'مستحبان في النوافل فقط', 'خاصان بصلاة العيد فقط', 'لا علاقة لهما بصحة الصلاة'],
    optionsEn: ['Essential pillars/conditions of prayer when able', 'Optional in all prayers', 'Only for Eid prayers', 'Not related to prayer validity'],
    correctIndex: 0,
    explanationAr: 'استقبال القبلة عند القدرة شرط لصحة الصلاة، وتكبيرة الإحرام ركن لا تنعقد الصلاة إلا به لقوله ﷺ: «تحريمها التكبير».',
    explanationEn: 'Facing the Qiblah when able is a prerequisite condition, and Takbirat al-Ihram is an essential pillar without which Salah does not begin.',
  },
  {
    id: 's5',
    track: 'seerah_fiqh',
    questionAr: 'ماذا آخى النبي ﷺ في المدينة ليقوّي أواصر المجتمع المسلم الناشئ؟',
    questionEn: 'What historic bond did the Prophet ﷺ establish in Madinah to unite the Muslim community?',
    optionsAr: ['المؤاخاة بين المهاجرين والأنصار', 'المنافسة على الأسواق', 'عزل المهاجرين في حي منفصل', 'الاكتفاء بعهد مؤقت ليوم واحد'],
    optionsEn: ['Brotherhood between the Muhajirin and the Ansar', 'Market competition only', 'Segregating neighborhoods permanently', 'A one-day truce only'],
    correctIndex: 0,
    explanationAr: 'آخى النبي ﷺ بين المهاجرين والأنصار في دار أنس بن مالك، فواسى الأنصار إخوانهم بأنفسهم وأموالهم في أروع صور التكافل.',
    explanationEn: 'The Prophet ﷺ paired the Muhajirin and Ansar in sacred brotherhood, creating an enduring model of solidarity and generosity.',
  },
  {
    id: 's6',
    track: 'seerah_fiqh',
    questionAr: 'ما المقصود بالعمل بقاعدة «الإحسان» كما بيّنها النبي ﷺ في حديث جبريل عليه السلام؟',
    questionEn: 'How did the Prophet ﷺ define "Ihsan" (spiritual excellence) in the famous Hadith of Jibril?',
    optionsAr: ['أن تعبد الله كأنك تراه، فإن لم تكن تراه فإنه يراك', 'أن تكثر من الجدل', 'أن تترك العمل للدنيا تمامًا', 'أن تتفاخر بعملك أمام الناس'],
    optionsEn: ['To worship Allah as though you see Him, and knowing that even if you do not see Him, He sees you', 'To debate frequently', 'To abandon all worldly livelihood', 'To boast openly about deeds'],
    correctIndex: 0,
    explanationAr: 'في حديث جبريل المتفق عليه: الإحسان هو مراقبة الله واستحضار عظمته في السر والعلن، وهو روح الإخلاص والتنافس الشريف.',
    explanationEn: 'In the agreed-upon Hadith of Jibril, Ihsan is worshipping Allah with deep mindfulness and sincerity as though seeing Him.',
  },
];

export function getFallbackQuizQuestions(
  track: KnowledgeTrackId,
  language: Language,
  count = 3,
  seedKey?: string
): KnowledgeQuizQuestion[] {
  const pool = CURATED_QUIZ_ENTRIES.filter((entry) => entry.track === track);
  const working = [...pool];

  // Deterministic rotation if seedKey is passed; light shuffle otherwise
  if (seedKey) {
    let hash = 0;
    for (let i = 0; i < seedKey.length; i += 1) {
      hash = (hash * 31 + seedKey.charCodeAt(i)) % 1000003;
    }
    const offset = working.length > 0 ? hash % working.length : 0;
    for (let i = 0; i < offset; i += 1) {
      const head = working.shift();
      if (head) working.push(head);
    }
  } else {
    for (let i = working.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [working[i], working[j]] = [working[j], working[i]];
    }
  }

  return working.slice(0, count).map((entry) => ({
    id: entry.id,
    track: entry.track,
    question: language === 'ar' ? entry.questionAr : entry.questionEn,
    options: language === 'ar' ? entry.optionsAr : entry.optionsEn,
    correctIndex: entry.correctIndex,
    explanation: language === 'ar' ? entry.explanationAr : entry.explanationEn,
  }));
}
