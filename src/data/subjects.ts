import type { NoteTag, StageKey, Subject } from '../types';

/**
 * Official Algerian 3AS Sciences Expérimentales subjects & coefficients.
 * Base total = 6 + 5 + 5 + 3 + 2 + 2 + 2 + 2 + 2 = 29 (+ optional Sports ×1 = 30).
 */
export const SUBJECTS: Subject[] = [
  { id: 'snv', nameAr: 'علوم الطبيعة والحياة', shortNameAr: 'العلوم الطبيعية', coefficient: 6, order: 1, pillar: 'snv', color: '#7c3aed' },
  { id: 'physics', nameAr: 'العلوم الفيزيائية', shortNameAr: 'الفيزياء', coefficient: 5, order: 2, pillar: 'physics', color: '#14b8a6' },
  { id: 'math', nameAr: 'الرياضيات', shortNameAr: 'الرياضيات', coefficient: 5, order: 3, pillar: 'math', color: '#f97316' },
  { id: 'arabic', nameAr: 'اللغة العربية', shortNameAr: 'العربية', coefficient: 3, order: 4, pillar: 'humanities', color: '#eab308' },
  { id: 'philosophy', nameAr: 'الفلسفة', shortNameAr: 'الفلسفة', coefficient: 2, order: 5, pillar: 'humanities', color: '#ec4899' },
  { id: 'french', nameAr: 'اللغة الفرنسية', shortNameAr: 'الفرنسية', coefficient: 2, order: 6, pillar: 'humanities', color: '#3b82f6' },
  { id: 'english', nameAr: 'اللغة الإنجليزية', shortNameAr: 'الإنجليزية', coefficient: 2, order: 7, pillar: 'humanities', color: '#06b6d4' },
  { id: 'hist-geo', nameAr: 'التاريخ والجغرافيا', shortNameAr: 'الاجتماعيات', coefficient: 2, order: 8, pillar: 'humanities', color: '#a855f7' },
  { id: 'islamic', nameAr: 'العلوم الإسلامية', shortNameAr: 'الإسلامية', coefficient: 2, order: 9, pillar: 'humanities', color: '#10b981' },
];

export const SUBJECT_BY_ID = new Map(SUBJECTS.map((s) => [s.id, s]));

export const BASE_COEFFICIENT_SUM = SUBJECTS.reduce((s, x) => s + x.coefficient, 0); // 29

export const STAGE_KEYS: StageKey[] = ['lessonDone', 'rulesWritten', 'exercisesDone'];

export const STAGE_LABELS: Record<StageKey, string> = {
  lessonDone: 'فهمت الدرس',
  rulesWritten: 'كتبت القوانين',
  exercisesDone: '3 تمارين على الأقل',
};

export const STAGE_SHORT_LABELS: Record<StageKey, string> = {
  lessonDone: 'فهمت الدرس',
  rulesWritten: 'كتبت القوانين',
  exercisesDone: '3 تمارين',
};

export const NOTE_TAG_KEYS: NoteTag[] = ['key-rule', 'bac-trap', 'review-question'];

export const NOTE_TAG_LABELS: Record<NoteTag, string> = {
  'key-rule': 'قانون مهم',
  'bac-trap': 'فخ في الباك',
  'review-question': 'سؤال للمراجعة',
};

export const TRIMESTER_LABELS: Record<1 | 2 | 3, string> = {
  1: 'الفصل 1',
  2: 'الفصل 2',
  3: 'الفصل 3',
};

export const STUDY_QUOTES: string[] = [
  'كل ساعة تركيز اليوم تقرّبك خطوة حقيقية من هدفك.',
  'التفوق لا يُبنى بالصدفة، بل باستمرارية يومية هادئة وإصرار.',
  'لا تؤجل مراجعة نقطة ضعفك؛ فهي أسرع طريق لرفع معدلك.',
  'ثلاث مواد تصنع الفارق الأكبر: العلوم (×6)، الفيزياء (×5)، والرياضيات (×5).',
  'استراحة قصيرة وتركيز عميق أفضل من ساعات طويلة مشتّتة.',
  'أخطاؤك في التمارين هي خريطتك السرية لـ 18/20 يوم الامتحان.',
];
