import type { IslamicQuoteCategory } from '../types';

export interface IslamicQuoteEntry {
  id: string;
  category: Exclude<IslamicQuoteCategory, 'all' | 'favorites'>;
  kind: 'ayah' | 'hadith' | 'dua';
  text: string;
  source: string;
}

export const ISLAMIC_CATEGORY_LABELS: Record<IslamicQuoteCategory, string> = {
  all: 'الكل',
  knowledge: 'طلب العلم',
  patience: 'الصبر والثبات',
  duas: 'أدعية المذاكرة',
  favorites: 'المفضلة',
};

/**
 * 20 authentic Quranic verses, Prophetic narrations, and study supplications.
 */
export const ISLAMIC_QUOTES: IslamicQuoteEntry[] = [
  // Category 1: طلب العلم (Seeking Knowledge)
  {
    id: 'iq-01',
    category: 'knowledge',
    kind: 'ayah',
    text: '﴿ وَقُل رَّبِّ زِدْنِي عِلْمًا ﴾',
    source: 'سورة طه: 114',
  },
  {
    id: 'iq-02',
    category: 'knowledge',
    kind: 'ayah',
    text: '﴿ يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ ﴾',
    source: 'سورة المجادلة: 11',
  },
  {
    id: 'iq-03',
    category: 'knowledge',
    kind: 'ayah',
    text: '﴿ إِنَّمَا يَخْشَى اللَّهَ مِنْ عِبَادِهِ الْعُلَمَاءُ ﴾',
    source: 'سورة فاطر: 28',
  },
  {
    id: 'iq-04',
    category: 'knowledge',
    kind: 'hadith',
    text: '« طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ »',
    source: 'سنن ابن ماجه (صحيح)',
  },
  {
    id: 'iq-05',
    category: 'knowledge',
    kind: 'hadith',
    text: '« مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ »',
    source: 'صحيح مسلم / جامع الترمذي',
  },
  {
    id: 'iq-06',
    category: 'knowledge',
    kind: 'hadith',
    text: '« مَنْ خَرَجَ فِي طَلَبِ الْعِلْمِ كَانَ فِي سَبِيلِ اللَّهِ حَتَّى يَرْجِعَ »',
    source: 'جامع الترمذي (صحيح)',
  },
  {
    id: 'iq-07',
    category: 'knowledge',
    kind: 'hadith',
    text: '« مَا مِنْ خَارِجٍ خَرَجَ مِنْ بَيْتِهِ فِي طَلَبِ الْعِلْمِ إِلَّا وَضَعَتْ لَهُ الْمَلَائِكَةُ أَجْنِحَتَهَا رِضًا بِمَا يَصْنَعُ »',
    source: 'سنن ابن ماجه (صحيح)',
  },
  {
    id: 'iq-08',
    category: 'knowledge',
    kind: 'hadith',
    text: '« إِذَا مَاتَ الْإِنْسَانُ انْقَطَعَ عَمَلُهُ إِلَّا مِنْ ثَلَاثٍ... صَدَقَةٍ جَارِيَةٍ، أَوْ عِلْمٍ يُنْتَفَعُ بِهِ، أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ »',
    source: 'صحيح مسلم',
  },
  {
    id: 'iq-09',
    category: 'knowledge',
    kind: 'hadith',
    text: '« سَلُوا اللَّهَ عِلْمًا نَافِعًا وَتَعَوَّذُوا بِاللَّهِ مِنْ عِلْمٍ لَا يَنْفَعُ »',
    source: 'سنن ابن ماجه (حسن)',
  },

  // Category 2: الصبر والثبات والتوكل (Patience, Perseverance & Reliance)
  {
    id: 'iq-10',
    category: 'patience',
    kind: 'ayah',
    text: '﴿ يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ ﴾',
    source: 'سورة البقرة: 153',
  },
  {
    id: 'iq-11',
    category: 'patience',
    kind: 'ayah',
    text: '﴿ إِنِّي جَزَيْتُهُمُ الْيَوْمَ بِمَا صَبَرُوا أَنَّهُمْ هُمُ الْفَائِزُونَ ﴾',
    source: 'سورة المؤمنون: 111',
  },
  {
    id: 'iq-12',
    category: 'patience',
    kind: 'ayah',
    text: '﴿ فَاصْبِرْ صَبْرًا جَمِيلًا ﴾',
    source: 'سورة المعارج: 5',
  },
  {
    id: 'iq-13',
    category: 'patience',
    kind: 'ayah',
    text: '﴿ وَاصْبِرْ لِحُكْمِ رَبِّكَ فَإِنَّكَ بِأَعْيُنِنَا ﴾',
    source: 'سورة الطور: 48',
  },
  {
    id: 'iq-14',
    category: 'patience',
    kind: 'ayah',
    text: '﴿ إِنَّ اللَّهَ لَا يُضِيعُ أَجْرَ مَنْ أَحْسَنَ عَمَلًا ﴾',
    source: 'سورة الكهف: 30',
  },
  {
    id: 'iq-15',
    category: 'patience',
    kind: 'ayah',
    text: '﴿ فَإِذَا عَزَمْتَ فَتَوَكَّلْ عَلَى اللَّهِ ﴾',
    source: 'سورة آل عمران: 159',
  },
  {
    id: 'iq-16',
    category: 'patience',
    kind: 'ayah',
    text: '﴿ إِنَّ مَعَ الْعُسْرِ يُسْرًا ﴾',
    source: 'سورة الشرح: 6',
  },
  {
    id: 'iq-17',
    category: 'patience',
    kind: 'hadith',
    text: '« وَمَا أُعْطِيَ أَحَدٌ عَطَاءً خَيْرًا وَأَوْسَعَ مِنَ الصَّبْرِ »',
    source: 'صحيح مسلم',
  },

  // Category 3: أدعية المذاكرة والفتح (Study Du'as)
  {
    id: 'iq-18',
    category: 'duas',
    kind: 'dua',
    text: '« اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا »',
    source: 'سنن ابن ماجه',
  },
  {
    id: 'iq-19',
    category: 'duas',
    kind: 'dua',
    text: '« اللَّهُمَّ انْفَعْنِي بِمَا عَلَّمْتَنِي، وَعَلِّمْنِي مَا يَنْفَعُنِي، وَزِدْنِي عِلْمًا »',
    source: 'جامع الترمذي (حسن)',
  },
  {
    id: 'iq-20',
    category: 'duas',
    kind: 'dua',
    text: '﴿ رَبِّ اشْرَحْ لِي صَدْرِي * وَيَسِّرْ لِي أَمْرِي ﴾',
    source: 'سورة طه: 25–26',
  },
];

export function filterIslamicQuotes(
  category: IslamicQuoteCategory,
  favoriteIds: string[]
): IslamicQuoteEntry[] {
  if (category === 'all') return ISLAMIC_QUOTES;
  if (category === 'favorites') {
    const favSet = new Set(favoriteIds);
    return ISLAMIC_QUOTES.filter((q) => favSet.has(q.id));
  }
  return ISLAMIC_QUOTES.filter((q) => q.category === category);
}
