import { CURRICULUM_2027 } from './curriculum2027';
import type {
  DailyGoal,
  DailyStudyLog,
  Flashcard,
  FocusSessionRecord,
  Lesson,
  MedHubState,
} from '../types';

function dateKeyOffset(offsetDays: number, base: Date = new Date()): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const FLASHCARD_SEEDS: Array<{
  id: string;
  subjectId: string;
  lessonId?: string;
  unit: string;
  front: string;
  back: string;
  weakSpot?: boolean;
}> = [
  {
    id: 'fc-snv-1',
    subjectId: 'snv',
    lessonId: 'snv-1',
    unit: 'الوحدة 1: تركيب البروتين',
    front: 'أين تحدث عمليتا الاستنساخ والترجمة وما العناصر الأساسية لكل منهما؟',
    back: '• الاستنساخ (النواة): ADN + إنزيم ARN بوليميراز + نكليوتيدات ريبية حرة ← ARNm.\n• الترجمة (الهيولى): ARNm + ريبوزومات + ARNt + أحماض أمينية + ATP ← متعدد الببتيد.',
  },
  {
    id: 'fc-snv-2',
    subjectId: 'snv',
    lessonId: 'snv-3',
    unit: 'الوحدة 2: العلاقة بين بنية ووظيفة البروتين',
    front: 'ما هي الروابط المسؤولة عن استقرار البنية الفراغية الثالثية للبروتين؟',
    back: 'أربع روابط بين جذور الأحماض الأمينية ($R$): جسر ثنائي الكبريت (تساهمية)، روابط شاردية، روابط هيدروجينية، وتجاذب الجذور الكارهة للماء.',
  },
  {
    id: 'fc-snv-3',
    subjectId: 'snv',
    lessonId: 'snv-4',
    unit: 'الوحدة 2: العلاقة بين بنية ووظيفة البروتين',
    front: 'كيف تتحدد شحنة الحمض الأميني مقارنة بـ $pH_i$؟',
    back: '• إذا كان $pH < pH_i$: يسلك سلوك قاعدة (شحنته موجبة $+$).\n• إذا كان $pH > pH_i$: يسلك سلوك حمض (شحنته سالبة $-$).\n• عند $pH = pH_i$: يكون متعادل الشحنة كهربائياً.',
    weakSpot: true,
  },
  {
    id: 'fc-snv-4',
    subjectId: 'snv',
    lessonId: 'snv-7',
    unit: 'الوحدة 4: الدفاع عن الذات (المناعة)',
    front: 'ما الفرق بين جزيئات CMH I و CMH II؟',
    back: '• CMH I: على سطح جميع الخلايا ذات النواة، يعرض الببتيد لـ LT8.\n• CMH II: فقط على الخلايا العارضة CPA (البلعميات، LB، التغصنية)، يعرضه لـ LT4.',
  },
  {
    id: 'fc-snv-5',
    subjectId: 'snv',
    lessonId: 'snv-10',
    unit: 'المجال 2: تحويل الطاقة',
    front: 'قارن بين الحصيلة الطاقوية (ATP) للتنفس الخلوي والتخمر الكحولي لكل جزيء غلوكوز.',
    back: '• التنفس الخلوي (أكسدة كلية): حوالي 36 إلى 38 $ATP$ + $6CO_2 + 6H_2O$.\n• التخمر الكحولي (أكسدة جزئية): 2 $ATP$ فقط + إيثانول + $CO_2$.',
  },
  {
    id: 'fc-phys-1',
    subjectId: 'physics',
    lessonId: 'phys-1',
    unit: 'الوحدة 1: المتابعة الزمنية',
    front: 'عرّف السرعة الحجمية للتفاعل وزمن نصف التفاعل $t_{1/2}$.',
    back: '$$v_{\\text{vol}}(t) = \\frac{1}{V_{\\text{tot}}} \\cdot \\frac{dx}{dt}$$\nزمن نصف التفاعل: $x(t_{1/2}) = \\frac{x_f}{2}$.',
  },
  {
    id: 'fc-phys-2',
    subjectId: 'physics',
    lessonId: 'phys-2',
    unit: 'الوحدة 2: التحولات النووية',
    front: 'اكتب قانون التناقص الإشعاعي والعلاقة بين $t_{1/2}$ وثابت التفكك $\\lambda$.',
    back: '$$N(t) = N_0 e^{-\\lambda t}, \\quad A(t) = \\lambda N(t)$$\n$$t_{1/2} = \\frac{\\ln 2}{\\lambda} \\approx \\frac{0.693}{\\lambda}$$',
  },
  {
    id: 'fc-phys-3',
    subjectId: 'physics',
    lessonId: 'phys-3',
    unit: 'الوحدة 2: التحولات النووية',
    front: 'كيف نحسب طاقة الربط النووية $E_\\ell$ وما دلالة $\\frac{E_\\ell}{A}$؟',
    back: '$$E_\\ell = \\Delta m \\cdot c^2 = [Z m_p + (A-Z)m_n - m_{\\text{noyau}}]c^2$$\nكلما كبرت $E_\\ell / A$ زاد استقرار النواة ($1\\,\\text{u} = 931.5\\,\\text{MeV}/c^2$).',
    weakSpot: true,
  },
  {
    id: 'fc-phys-4',
    subjectId: 'physics',
    lessonId: 'phys-4',
    unit: 'الوحدة 3: الظواهر الكهربائية',
    front: 'اكتب المعادلة التفاضلية وثابت الزمن والطاقة المخزنة في دارة $RC$.',
    back: 'عند الشحن: $RC\\frac{du_C}{dt} + u_C = E$، الحل: $u_C(t) = E(1 - e^{-t/\\tau})$.\n$$\\tau = RC, \\quad E_C = \\frac{1}{2}Cu_C^2$$',
  },
  {
    id: 'fc-phys-5',
    subjectId: 'physics',
    lessonId: 'phys-6',
    unit: 'الوحدة 4: الأحماض والأسس',
    front: 'ما العلاقة بين $\\text{pH}$ و $\\text{pK}_a$ لثنائية حمض/أساس $(AH/A^-)$؟',
    back: '$$\\text{pH} = \\text{pK}_a + \\log\\left(\\frac{[A^-]_{\\text{eq}}}{[AH]_{\\text{eq}}}\\right)$$',
  },
  {
    id: 'fc-math-1',
    subjectId: 'math',
    lessonId: 'math-1',
    unit: 'الدوال العددية',
    front: 'اذكر نص مبرهنة القيم المتوسطة لحل المعادلة $f(x) = k$ بحل وحيد.',
    back: 'إذا كانت $f$ مستمرة ورتيبة تماماً على $[a, b]$، وكان $k$ محصوراً بين $f(a)$ و $f(b)$، فإن $f(x) = k$ تقبل حلاً وحيداً $\\alpha \\in ]a, b[$.',
  },
  {
    id: 'fc-math-2',
    subjectId: 'math',
    lessonId: 'math-3',
    unit: 'الدالتان الأسية واللوغاريتمية',
    front: 'ما هي النهايات الشهيرة للدالة الأسية $e^x$؟',
    back: '$$\\lim_{x\\to +\\infty} \\frac{e^x}{x^n} = +\\infty, \\quad \\lim_{x\\to -\\infty} x^n e^x = 0, \\quad \\lim_{x\\to 0} \\frac{e^x - 1}{x} = 1$$',
  },
  {
    id: 'fc-math-3',
    subjectId: 'math',
    lessonId: 'math-4',
    unit: 'الدالتان الأسية واللوغاريتمية',
    front: 'ما النهايات الشهيرة للدالة $\\ln(x)$ ومشتقة $\\ln(u)$؟',
    back: '$$\\lim_{x\\to 0^+} x^n \\ln x = 0, \\quad \\lim_{x\\to +\\infty} \\frac{\\ln x}{x^n} = 0$$\nمشتقة المركب: $(\\ln u)\' = \\frac{u\'}{u}$ ($u(x) > 0$).',
    weakSpot: true,
  },
  {
    id: 'fc-math-4',
    subjectId: 'math',
    lessonId: 'math-6',
    unit: 'الدوال الأصلية والتكامل',
    front: 'اكتب صيغة التكامل بالتجزئة.',
    back: '$$\\int_a^b u(x)v\'(x)\\,dx = [u(x)v(x)]_a^b - \\int_a^b u\'(x)v(x)\\,dx$$',
  },
  {
    id: 'fc-math-5',
    subjectId: 'math',
    lessonId: 'math-8',
    unit: 'الأعداد المركبة والفضاء',
    front: 'اكتب الشكل الأسي للعدد المركب ودستور موافر.',
    back: '$$z = r e^{i\\theta}, \\quad (e^{i\\theta})^n = e^{in\\theta} = \\cos(n\\theta) + i\\sin(n\\theta)$$',
  },
  {
    id: 'fc-phil-1',
    subjectId: 'philosophy',
    lessonId: 'phil-1',
    unit: 'فلسفة العلوم',
    front: 'ما الفرق الجوهري بين السؤال العلمي والسؤال الفلسفي؟',
    back: 'العلمي: جزئي، حسي، كمي ويقبل التجريب.\nالفلسفي: كلي، عقلي وتأملي تتعدد فيه الحلول ولا يُحسم نهائياً.',
  },
];

export function createStarterState(now: Date = new Date()): MedHubState {
  const nowIso = now.toISOString();
  const orderBySubject = new Map<string, number>();

  const lessons: Lesson[] = CURRICULUM_2027.map((seed) => {
    const order = (orderBySubject.get(seed.subjectId) ?? 0) + 1;
    orderBySubject.set(seed.subjectId, order);
    return {
      id: seed.id,
      subjectId: seed.subjectId,
      trimester: seed.trimester,
      unit: seed.unit,
      title: seed.title,
      order,
      stages: {
        lessonDone: Boolean(seed.stages?.lessonDone),
        rulesWritten: Boolean(seed.stages?.rulesWritten),
        exercisesDone: Boolean(seed.stages?.exercisesDone),
      },
      confidence: seed.confidence ?? 1,
      weakSpot: Boolean(seed.weakSpot),
      notes: seed.notes ?? '',
      noteTags: seed.noteTags ?? [],
      noteUpdatedAt: seed.notes && seed.notes.trim().length > 0 ? nowIso : undefined,
      mistakes: seed.mistakes ?? [],
      updatedAt: nowIso,
    };
  });

  const flashcards: Flashcard[] = FLASHCARD_SEEDS.map((seed) => ({
    ...seed,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: nowIso,
  }));

  const samplePattern = [
    150, 195, 165, 220, 240, 180, 210, 260, 190, 235,
    205, 175, 250, 275, 210, 190, 245, 285, 220, 195,
    230, 265, 200, 190, 255, 290, 215, 240, 270, 165,
  ];
  const studyLogs: DailyStudyLog[] = samplePattern.map((mins, idx) => {
    const offset = idx - (samplePattern.length - 1);
    return {
      date: dateKeyOffset(offset, now),
      minutes: mins,
      lessonsMastered: idx % 3 === 0 ? 1 : idx % 7 === 0 ? 2 : 0,
      flashcardsReviewed: Math.round(mins / 9) + (idx % 5),
    };
  });

  const dailyGoals: DailyGoal[] = [
    {
      id: 'goal-1',
      title: 'مراجعة الأحماض الأمينية والهجرة الكهربائية',
      completed: false,
      subjectId: 'snv',
      lessonId: 'snv-4',
      createdAt: nowIso,
    },
    {
      id: 'goal-2',
      title: 'حل تمرين بكالوريا حول طاقة الربط النووية',
      completed: true,
      subjectId: 'physics',
      lessonId: 'phys-3',
      createdAt: nowIso,
    },
    {
      id: 'goal-3',
      title: 'إكمال 10 بطاقات تعليمية في الرياضيات',
      completed: false,
      subjectId: 'math',
      createdAt: nowIso,
    },
  ];

  const focusSessions: FocusSessionRecord[] = [
    {
      id: 'fs-1',
      subjectId: 'snv',
      mode: '50/10',
      minutes: 50,
      completedAt: new Date(now.getTime() - 2 * 3600_000).toISOString(),
    },
    {
      id: 'fs-2',
      subjectId: 'physics',
      mode: '50/10',
      minutes: 50,
      completedAt: new Date(now.getTime() - 5 * 3600_000).toISOString(),
    },
    {
      id: 'fs-3',
      subjectId: 'math',
      mode: '25/5',
      minutes: 25,
      completedAt: new Date(now.getTime() - 26 * 3600_000).toISOString(),
    },
  ];

  return {
    lessons,
    flashcards,
    dailyGoals,
    studyLogs,
    focusSessions,
    gradeSim: {
      autoSync: false,
      includeSports: true,
      sportsGrade: 18,
      manualGrades: {
        snv: 17.5,
        physics: 16.5,
        math: 16.0,
        arabic: 15.5,
        philosophy: 14.5,
        french: 16.0,
        english: 17.0,
        'hist-geo': 15.5,
        islamic: 17.5,
      },
    },
    profile: {
      name: 'طالب البكالوريا 2027',
      title: 'شعبة العلوم التجريبية — BAC 2027',
      avatar: 'scholar-1',
      targetAverage: 17.5,
      dailyTargetMinutes: 240,
      bacExamDate: '2027-06-13',
      xp: 1240,
      streakDays: 11,
      lastStudyDate: dateKeyOffset(0, now),
    },
    settings: {
      theme: 'pastel',
      colorMode: 'dark',
      nightMode: true,
      oledBlack: false,
      oledDim: 0,
      customCursor: false,
      startupPreference: 'ask',
      customFocusMinutes: 40,
      deskLayout: 'focus',
      disableParticles: false,
      ambientWeather: 'off',
      recommendationMode: 'balanced',
    },
    companion: {
      petName: 'باري',
      activeTab: 'islamic',
      islamicCategory: 'all',
      favoriteIslamicIds: ['iq-01', 'iq-16', 'iq-20'],
      quietMode: false,
      hidden: false,
    },
    activeSession: null,
    lastSession: {
      id: 'sess-seed-1',
      subjectId: 'snv',
      unitId: 'الوحدة 2: العلاقة بين البنية والوظيفة',
      lessonId: 'snv-4',
      activity: 'resume',
      timerMode: '50/10',
      startedAt: new Date(now.getTime() - 18 * 3600_000).toISOString(),
      status: 'paused',
    },
    reminderSettings: {
      enabled: true,
      categories: ['rule', 'exam-trap', 'methodology', 'study-tip'],
      manualOnly: false,
      hideDuringFocus: false,
    },
    bookmarkedReminders: [],
    clearedAlertKeys: [],
    mistakes: [],
    bacPapers: [],
    sessionHistory: [],
  };
}

export function getTodayKey(now: Date = new Date()): string {
  return dateKeyOffset(0, now);
}
