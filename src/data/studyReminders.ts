export type ReminderCategory =
  | 'rule'
  | 'exam-trap'
  | 'methodology'
  | 'study-tip';

export type SubjectKey =
  | 'sciences'
  | 'physics'
  | 'math'
  | 'arabic'
  | 'philosophy'
  | 'islamic'
  | 'histgeo'
  | 'french'
  | 'english';

export interface StudyReminder {
  id: string;
  subjectId?: SubjectKey;
  /** Keywords matched case-insensitively against the active unit or lesson title */
  unitHints?: string[];
  activity?: Array<
    'learn' | 'continue' | 'review' | 'exercises' | 'flashcards' | 'free-focus'
  >;
  /** 0 = not started, 1 = understood only, 2 = understood + rules written */
  masteryStage?: number[];
  category: ReminderCategory;
  textAr: string;
  /** Isolated KaTeX expression rendered inside dir="ltr" */
  formula?: string;
  priority: number;
  sourceType: 'verified-curriculum' | 'general-study-tip' | 'personal-note';
  verified: boolean;
  createdAt?: string;
  isCustom?: boolean;
}

export const REMINDER_CATEGORY_LABELS: Record<ReminderCategory, string> = {
  rule: 'قانون مهم',
  'exam-trap': 'فخ في الباك',
  methodology: 'منهجية',
  'study-tip': 'نصيحة ومراجعة',
};

const APP_TO_SUBJECT_KEY: Record<string, SubjectKey> = {
  snv: 'sciences',
  sciences: 'sciences',
  physics: 'physics',
  math: 'math',
  arabic: 'arabic',
  philosophy: 'philosophy',
  islamic: 'islamic',
  'hist-geo': 'histgeo',
  histgeo: 'histgeo',
  french: 'french',
  english: 'english',
};

const SUBJECT_KEY_TO_APP: Record<SubjectKey, string> = {
  sciences: 'snv',
  physics: 'physics',
  math: 'math',
  arabic: 'arabic',
  philosophy: 'philosophy',
  islamic: 'islamic',
  histgeo: 'hist-geo',
  french: 'french',
  english: 'english',
};

export function toSubjectKey(subjectId?: string | null): SubjectKey | null {
  if (!subjectId) return null;
  return APP_TO_SUBJECT_KEY[subjectId] ?? null;
}

export function fromSubjectKey(key?: SubjectKey | string): string | undefined {
  if (!key) return undefined;
  return SUBJECT_KEY_TO_APP[key as SubjectKey] ?? key;
}

export const STUDY_REMINDERS_3AS: StudyReminder[] = [
  // =========================================================================
  // 1. علوم الطبيعة والحياة (Sciences Naturelles ×6) — ALL 8 UNITS COVERED
  // =========================================================================
  {
    id: 'sn-u1-1',
    subjectId: 'sciences',
    unitHints: ['تركيب البروتين', 'الاستنساخ', 'الترجمة'],
    category: 'rule',
    textAr:
      "يقرأ إنزيم ARN بوليميراز السلسلة المستنسخة من 3' نحو 5' ليركّب خيط ARNm في الاتجاه المعاكس.",
    formula: "3' \\to 5' \\; (\\text{ADN}) \\implies 5' \\to 3' \\; (\\text{ARNm})",
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-u1-2',
    subjectId: 'sciences',
    unitHints: ['تركيب البروتين', 'الشفرة', 'الترجمة'],
    category: 'exam-trap',
    textAr:
      'فخ في الباك: رامزات التوقف (UAA, UAG, UGA) لا تُشفّر لأي حمض أميني، لذا لا تحسبها ضمن عدد الأحماض الأمينية في السلسلة.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-u2-1',
    subjectId: 'sciences',
    unitHints: ['البنية', 'الفراغية', 'وظيفة البروتين'],
    category: 'rule',
    textAr:
      'تستقر البنية الفراغية الثالثية للبروتين بفضل 4 روابط بين السلاسل الجانبية R: كبريتية (S-S)، شاردية، هيدروجينية، وكارهة للماء.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-u3-1',
    subjectId: 'sciences',
    unitHints: ['الإنزيمي', 'الإنزيم'],
    category: 'exam-trap',
    textAr:
      'فرّق بدقة: الحرارة المرتفعة تُخرّب بنية الإنزيم تخريباً غير عكسي، أما البرودة الشديدة فتُثبّط نشاطه مؤقتاً بشكل عكسي فقط.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-u4-1',
    subjectId: 'sciences',
    unitHints: ['الدفاع', 'المناعة', 'الذات', 'VIH'],
    category: 'rule',
    textAr:
      'في المناعة: جزيئات CMH I توجد على جميع الخلايا ذات النواة وتُعرَض لـ LT8 (عبر CD8)، بينما CMH II تخص الـ CPA والـ LB وتُعرَض لـ LT4 (عبر CD4).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-u5-1',
    subjectId: 'sciences',
    unitHints: ['العصبي', 'المشبكي', 'كمون'],
    category: 'rule',
    textAr:
      'زوال الاستقطاب ناتج عن تدفق داخلي لشوارد Na+ عبر قنوات فولطية، وعودة الاستقطاب عن تدفق خارجي لـ K+، بينما تحافظ مضخة Na+/K+ على ثبات التوزع الشاردي.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-u6-1',
    subjectId: 'sciences',
    unitHints: ['الضوئي', 'التركيب الضوئي', 'كالفن'],
    category: 'rule',
    textAr:
      'تحدث المرحلة الكيموضوئية في غشاء التيلاكويد (تحلل الماء + إنتاج ATP و NADPH,H+)، بينما تحدث حلقة كالفن في الحشوة لتثبيت CO2.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-u7-1',
    subjectId: 'sciences',
    unitHints: ['التنفس', 'التخمر', 'ATP'],
    category: 'rule',
    textAr:
      'التحلل السكري يحدث في الهيولى وهو مشترك بين التنفس والتخمر، أما أكسدة حمض البيروفيك والفسفرة التأكسدية فتتمان داخل الميتوكوندري.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-u8-1',
    subjectId: 'sciences',
    unitHints: ['التكتونية', 'الصفائح', 'الغوص', 'الظهرة', 'الكرة الأرضية'],
    category: 'rule',
    textAr:
      'في التكتونية: تنتشر الموجات P في الأوساط الصلبة والسائلة معاً، بينما تختفي الموجات S في النواة الخارجية السائلة عند انقطاع غوتنبرغ (2900 km).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-u8-2',
    subjectId: 'sciences',
    unitHints: ['التكتونية', 'الغوص', 'الظهرة'],
    category: 'exam-trap',
    textAr:
      'ميّز بدقة: براكين مناطق الغوص انفجارية (ماغما أنديزيتي غني بالسيليس والغازات)، أما براكين الظهرات فطفحية (ماغما بازلتي مائع).',
    priority: 9,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'sn-meth',
    subjectId: 'sciences',
    category: 'methodology',
    textAr:
      'منهجية العلوم: التحليل قراءة موضوعية للمعطيات دون شرح، التفسير ربط السبب بالنتيجة (لماذا؟)، والاستنتاج هو المعلومة العلمية الجديدة المستخلصة.',
    priority: 8,
    sourceType: 'verified-curriculum',
    verified: true,
  },

  // =========================================================================
  // 2. العلوم الفيزيائية (Physics ×5) — ALL 7 UNITS COVERED
  // =========================================================================
  {
    id: 'ph-u1-1',
    subjectId: 'physics',
    unitHints: ['المتابعة الزمنية', 'تحول كيميائي', 'الحركية'],
    category: 'exam-trap',
    textAr:
      'انتبه: زمن نصف التفاعل هو المدة اللازمة لبلوغ التقدم نصف قيمته النهائية وليس الأعظمية إلا إذا كان التفاعل تاماً.',
    formula: 'x(t_{1/2}) = \\frac{x_f}{2}',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ph-u1-2',
    subjectId: 'physics',
    unitHints: ['المتابعة الزمنية', 'السرعة'],
    category: 'rule',
    textAr:
      'في السرعة الحجمية للتفاعل، استعمل الحجم الكلي للمزيج التفاعلي VT وليس حجم محلول واحد فقط.',
    formula: 'v_{\\text{vol}}(t) = \\frac{1}{V_T}\\frac{dx}{dt}',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ph-u2-1',
    subjectId: 'physics',
    unitHints: ['ميكانيكية', 'نيوتن', 'السقوط', 'القذيفة', 'الأقمار'],
    category: 'methodology',
    textAr:
      'قبل تطبيق القانون الثاني لنيوتن، اذكر دائماً: الجملة المدروسة، المرجع الغاليلي المناسب، ومثّل القوى الخارجية قبل الإسقاط.',
    formula: '\\sum \\vec{F}_{\\text{ext}} = m\\vec{a}',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ph-u3-1',
    subjectId: 'physics',
    unitHints: ['كهربائية', 'RC', 'المكثفة'],
    category: 'rule',
    textAr:
      'في ثنائي القطب RC: عند t = τ يبلغ الشحن 63% من القيمة العظمى وينخفض التفريغ إلى 37% منها، ويقطع المماس عند الصفر المقارب عند τ.',
    formula: '\\tau = R \\cdot C',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ph-u3-2',
    subjectId: 'physics',
    unitHints: ['كهربائية', 'RL', 'الوشيعة'],
    category: 'exam-trap',
    textAr:
      'فخ شائع في RL: لا تنسَ المقاومة الداخلية للوشيعة r عند حساب ثابت الزمن أو كتابة المعادلة التفاضلية.',
    formula: '\\tau = \\frac{L}{R + r}',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ph-u4-1',
    subjectId: 'physics',
    unitHints: ['التوازن', 'pH', 'المعايرة', 'حمض'],
    category: 'rule',
    textAr:
      'عند نقطة نصف التكافؤ في معايرة حمض ضعيف بأساس قوي (أو العكس)، تتساوى تراكيز الصفة الحمضية والأساسية ويكون:',
    formula: '\\text{pH}_{E/2} = \\text{p}K_a',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ph-u5-1',
    subjectId: 'physics',
    unitHints: ['نووية', 'الإشعاعي', 'الربط', 'الانشطار'],
    category: 'exam-trap',
    textAr:
      'في النووي: إذا كانت الكتلة بـ u فاضرب مباشرة في 931.5 للحصول على MeV، وتذكّر التحويل إلى الجول (× 1.6×10⁻¹³) عند حساب المردود أو الاستطاعة.',
    formula: 'E_l = \\Delta m \\cdot c^2, \\quad 1\\,\\text{u} = 931.5\\,\\text{MeV}/c^2',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ph-u6-1',
    subjectId: 'physics',
    unitHints: ['مراقبة', 'الأسترة', 'الإماهة'],
    category: 'exam-trap',
    textAr:
      'في تفاعل الأسترة: الوسيط (H2SO4) والتسخين يسرّعان التفاعل فقط ولا يغيّران المردود؛ لتحسين المردود ننزع أحد النواتج أو نزيد أحد المتفاعلات.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ph-u7-1',
    subjectId: 'physics',
    unitHints: ['المهتزة', 'الاهتزازات', 'النواس', 'LC'],
    category: 'rule',
    textAr:
      'في الاهتزازات الحرة غير المتخامدة تكون الطاقة الكلية محفوظة، ويُعطى الدور الذاتي للدارة LC وللنواس المرن بـ:',
    formula: 'T_0 = 2\\pi\\sqrt{LC} \\quad \\text{و} \\quad T_0 = 2\\pi\\sqrt{\\frac{m}{k}}',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ph-meth',
    subjectId: 'physics',
    category: 'methodology',
    textAr:
      'قبل التعويض العددي في أي تمرين فيزياء، حوّل المقادير إلى الجملة الدولية SI (الكتلة بـ kg، الزمن بـ s، السعة بـ F) واكتب الوحدة بوضوح.',
    priority: 8,
    sourceType: 'verified-curriculum',
    verified: true,
  },

  // =========================================================================
  // 3. الرياضيات (Mathematics ×5) — ALL 9 UNITS COVERED
  // =========================================================================
  {
    id: 'ma-u1-1',
    subjectId: 'math',
    unitHints: ['النهايات', 'الاستمرارية', 'المتوسطة'],
    category: 'rule',
    textAr:
      'لاستعمال مبرهنة القيم المتوسطة لإثبات وجود حل وحيد على [a, b]، تحقّق من الشروط الثلاثة: الاستمرارية، الرتابة التامة، وحصر k (أو f(a)·f(b) < 0).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ma-u2-1',
    subjectId: 'math',
    unitHints: ['الاشتقاقية', 'الدوال', 'المماس', 'الانعطاف'],
    category: 'exam-trap',
    textAr:
      "لا تكفي f''(x0) = 0 لإثبات وجود نقطة انعطاف؛ يجب التحقق من أن المشتقة الثانية تنعدم وتغيّر إشارتها عند x0.",
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ma-u3-1',
    subjectId: 'math',
    unitHints: ['الأسية', 'exp'],
    category: 'rule',
    textAr:
      'تذكّر مشتقة الدالة الأسية المركبة ونهايات التزايد المقارن عند +∞ (الأسية تغلب كثيرات الحدود، وكثيرات الحدود تغلب اللوغاريتم):',
    formula: "(e^u)' = u'e^u, \\quad \\lim_{x\\to+\\infty}\\frac{e^x}{x^n}=+\\infty",
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ma-u4-1',
    subjectId: 'math',
    unitHints: ['اللوغاريتمية', 'ln'],
    category: 'exam-trap',
    textAr:
      'قبل حل أي معادلة أو متراجحة لوغاريتمية، عيّن مجموعة التعريف أولاً (ما بداخل ln موجب تماماً) ثم قارن الحلول بها.',
    formula: '\\ln(u(x)) \\text{ معرف} \\iff u(x) > 0',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ma-u5-1',
    subjectId: 'math',
    unitHints: ['المتتاليات', 'التراجع'],
    category: 'methodology',
    textAr:
      'في البرهان بالتراجع التزم بالخطوات الثلاث: التحقق من أجل الحد الأول n0، فرض صحة الخاصية من أجل n، ثم برهانها من أجل n+1.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ma-u5-2',
    subjectId: 'math',
    unitHints: ['المتتاليات', 'التقارب'],
    category: 'rule',
    textAr:
      'كل متتالية متزايدة ومحدودة من الأعلى فهي متقاربة، وكل متتالية متناقصة ومحدودة من الأسفل فهي متقاربة (لكن الحد الأعلى ليس بالضرورة هو النهاية).',
    priority: 9,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ma-u6-1',
    subjectId: 'math',
    unitHints: ['الأصلية', 'التكاملي', 'التكامل', 'المساحات'],
    category: 'exam-trap',
    textAr:
      'عند حساب مساحة حيز بالتكامل، راعِ الوضعية النسبية (المساحة دوماً موجبة) ولا تنسَ الضرب في وحدة المساحة u.a.',
    formula: '\\mathcal{A} = \\int_a^b |f(x) - g(x)|\\,dx \\times \\text{u.a.}',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ma-u7-1',
    subjectId: 'math',
    unitHints: ['الاحتمالات', 'برنولي', 'المتغير العشوائي'],
    category: 'rule',
    textAr:
      'ميّز بين الاحتمال الشرطي واحتمال التقاطع، وتأكّد أن مجموع احتمالات كل فروع الشجرة الخارجة من نفس العقدة يساوي 1.',
    formula: 'P_A(B) = \\frac{P(A \\cap B)}{P(A)}',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ma-u8-1',
    subjectId: 'math',
    unitHints: ['المركبة', 'التحويلات', 'موافر'],
    category: 'rule',
    textAr:
      "في التحويل z' = az + b: إذا كان a=1 فهو انسحاب، إذا كان |a|=1 و a≠1 فهو دوران، وإذا كان a حقيقياً ≠ 1 فهو تحاكٍ.",
    formula: "z' = az + b \\quad (a \\in \\mathbb{C}^*)",
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ma-u9-1',
    subjectId: 'math',
    unitHints: ['الفضاء', 'الجداء السلمي', 'المستوي', 'المستقيم'],
    category: 'rule',
    textAr:
      'في الهندسة في الفضاء: شعاع ناظم المستوي ax+by+cz+d=0 هو (a,b,c)، وتُحسب مسافة نقطة M0 عن المستوي بالقانون:',
    formula: 'd(M_0, P) = \\frac{|ax_0 + by_0 + cz_0 + d|}{\\sqrt{a^2 + b^2 + c^2}}',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },

  // =========================================================================
  // 4. اللغة العربية وآدابها (Arabic ×3) — ALL 7 UNITS COVERED
  // =========================================================================
  {
    id: 'ar-u1-1',
    subjectId: 'arabic',
    unitHints: ['الضعف', 'الانحطاط', 'المديح', 'الزهد', 'ابن خلدون'],
    category: 'rule',
    textAr:
      'في عصر الضعف: ظهر المديح النبوي والزهد كرد فعل على تيار اللهو والمجون، بينما يجمع النثر العلمي المتأدب (ابن خلدون) بين الدقة العلمية والجمال الأدبي.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ar-u2-1',
    subjectId: 'arabic',
    unitHints: ['المنفى', 'النهضة', 'الإصلاحي', 'البارودي', 'شوقي'],
    category: 'rule',
    textAr:
      'شعر المنفى يتّبع المذهب الكلاسيكي (الإحياء والبعث): وحدة الوزن والقافية، التصريع، القاموس القديم، ومحاكاة الفحول مع صدق الشوق والحنين.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ar-u3-1',
    subjectId: 'arabic',
    unitHints: ['المهجري', 'المهجر', 'الرابطة القلمية', 'أبو ماضي'],
    category: 'rule',
    textAr:
      'من أبرز خصائص الأدب المهجري (الرابطة القلمية): النزعة الإنسانية والتأملية، توظيف الطبيعة، الوحدة العضوية، وسهولة اللغة وعمق الإيحاء.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ar-u4-1',
    subjectId: 'arabic',
    unitHints: ['التحرري', 'السياسي', 'الالتزام', 'الثورة', 'فلسطين'],
    category: 'methodology',
    textAr:
      'عند تعريف الالتزام في الشعر السياسي، ركّز على تسخير الشاعر لقلمه لمعالجة قضايا أمته السياسية والاجتماعية واقتراح الحلول بصدق ووعي.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ar-u5-1',
    subjectId: 'arabic',
    unitHints: ['الشعر الحر', 'المعاصر', 'الحزن', 'الرمز', 'الأسطورة'],
    category: 'rule',
    textAr:
      'الشعر الحر (شعر التفعيلة) يقوم على نظام السطر الشعري ووحدة التفعيلة بدل البيت، وتنويع القافية، والوحدة العضوية، وتوظيف الرمز والأسطورة.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ar-u6-1',
    subjectId: 'arabic',
    unitHints: ['النثر الحديث', 'المقال', 'الإبراهيمي', 'القصة', 'المسرح'],
    category: 'rule',
    textAr:
      'في فن المقال: احرص على إبراز المنهجية (مقدمة، عرض، خاتمة)، وحدة الموضوع، النزعة الإصلاحية/النقدية، والجمع بين الإقناع العقلي والجمال اللغوي.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ar-u7-1',
    subjectId: 'arabic',
    unitHints: ['البناء اللغوي', 'إعراب', 'إذا'],
    category: 'rule',
    textAr:
      '«إذا» الظرفية تُعرب: ظرف لما يستقبل من الزمان متضمن معنى الشرط غير جازم خافض لشرطه منصوب بجوابه؛ والاسم المرفوع بعدها فاعل أو نائب فاعل لفعل محذوف يفسره المذكور.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ar-u7-2',
    subjectId: 'arabic',
    unitHints: ['البناء اللغوي', 'لولا', 'لو'],
    category: 'exam-trap',
    textAr:
      'بعد «لولا» الامتناعية، يُعرب الاسم المرفوع دائماً مبتدأً مرفوعاً وخبره محذوف وجوباً تقديره «موجود».',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ar-u7-3',
    subjectId: 'arabic',
    unitHints: ['البناء اللغوي', 'البلاغة', 'الصور البيانية', 'الجمل'],
    category: 'rule',
    textAr:
      'في إعراب الجمل: الجملة بعد النكرات المحضة تُعرب صفة، وبعد المعارف تُعرب حالاً، أما جملة جواب الشرط الجازم المقترن بالفاء فلها محل جزم.',
    priority: 9,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'ar-meth',
    subjectId: 'arabic',
    category: 'methodology',
    textAr:
      'في التلخيص (البناء الفكري): التزم بمضمون النص فقط، استعمل أسلوبك الخاص، حافظ على نفس الضمير، وتجنّب العبارات مثل «يقول الكاتب».',
    priority: 8,
    sourceType: 'verified-curriculum',
    verified: true,
  },

  // =========================================================================
  // 5. الفلسفة (Philosophy ×2) — ALL 4 PROBLEMATICS / 8 LESSONS COVERED
  // =========================================================================
  {
    id: 'phi-u1-1',
    subjectId: 'philosophy',
    unitHints: ['المشكلة', 'الإشكالية', 'السؤال'],
    category: 'methodology',
    textAr:
      'في مقالة المقارنة (المشكلة العلمية والإشكالية الفلسفية): لا تكتفِ بأوجه الاختلاف والتشابه؛ محطة «طبيعة العلاقة» (التكامل والتداخل) أساسية في سلم التنقيط.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'phi-u2-1',
    subjectId: 'philosophy',
    unitHints: ['الرياضيات', 'فلسفة العلوم'],
    category: 'rule',
    textAr:
      'في فلسفة الرياضيات، ميّز بين سؤالين مختلفين: أصل المفاهيم الرياضية (العقل مقابل التجربة الحسية) وقيمة نتائجها (مطلقة إقليدية مقابل نسبية معاصرة).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'phi-u2-2',
    subjectId: 'philosophy',
    unitHints: ['المادة', 'البيولوجيا', 'الاستقراء', 'التجريب'],
    category: 'rule',
    textAr:
      'في البيولوجيا: تشير عوائق التجريب إلى خصوصية الكائن الحي (الوحدة العضوية، الفردية، التغير المستمر)، لكن تطور التقنيات الحديثة مكّن من تجاوز كثير منها.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'phi-u2-3',
    subjectId: 'philosophy',
    unitHints: ['الإنسانية', 'التاريخ', 'علم النفس', 'علم الاجتماع'],
    category: 'rule',
    textAr:
      'في العلوم الإنسانية: أبرز العوائق هي الوعي والحرية وصعوبة الموضوعية والتكرار، غير أن تكييف المنهج (النقد الوثائقي، الإحصاء، الملاحظة) حقّق نتائج علمية معتبرة.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'phi-u3-1',
    subjectId: 'philosophy',
    unitHints: ['الأنا', 'الغير', 'العلاقات'],
    category: 'rule',
    textAr:
      'في الشعور بالأنا والغير: قابل بين الوعي الداخلي/الحدس (ديكارت وبرغسون) وضرورة الغير والمغايرة في بناء الوعي بالذات (هيغل وسارتر).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'phi-u3-2',
    subjectId: 'philosophy',
    unitHints: ['الحرية', 'المسؤولية'],
    category: 'rule',
    textAr:
      'في الحرية والمسؤولية: اربط الحرية بحدود الحتمية (الفيزيائية والاجتماعية والنفسية) وبشروط المسؤولية الأخلاقية والقانونية (العقل، الوعي، والاختيار).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'phi-u3-3',
    subjectId: 'philosophy',
    unitHints: ['العنف', 'التسامح'],
    category: 'rule',
    textAr:
      'في العنف والتسامح: فرّق بين التسامح الإيجابي القائم على الحوار والاعتراف بالاختلاف وبين الخنوع؛ فمقاومة الظلم دفاعاً عن الحق لا تُعدّ عنفاً عدوانياً.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'phi-u4-1',
    subjectId: 'philosophy',
    unitHints: ['المنطق', 'المنطقي', 'انطباق الفكر'],
    category: 'rule',
    textAr:
      'في المنطق الصوري: التزام الفكر بقوانينه (الهوية، عدم التناقض، الثالث المرفوع) يضمن السلامة الصورية للاستدلال، لكنه لا يكفي وحده للتحقق من الصدق المادي الواقعي.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'phi-meth-1',
    subjectId: 'philosophy',
    category: 'methodology',
    textAr:
      'في المقالة الجدلية: لا تبدأ بعرض رأيك الشخصي في المقدمة، بل ابرز العناد الفكري أولاً ثم اطرح الإشكال، واترك التركيب أو التغليب بعد نقد الموقفين.',
    priority: 9,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'phi-meth-2',
    subjectId: 'philosophy',
    category: 'exam-trap',
    textAr:
      'فخ في الاستقصاء بالوضع: لا تصغ السؤال بـ «هل» ولا تُشكّك في الأطروحة؛ ابدأ بالفكرة الشائعة ثم نقيضها واطرح السؤال بـ «كيف نثبت صحة...؟».',
    priority: 9,
    sourceType: 'verified-curriculum',
    verified: true,
  },

  // =========================================================================
  // 6. العلوم الإسلامية (Islamic Sciences ×2) — ALL 17 LESSONS COVERED
  // =========================================================================
  {
    id: 'is-01',
    subjectId: 'islamic',
    unitHints: ['العقيدة', 'تثبيت العقيدة'],
    category: 'rule',
    textAr:
      'وسائل القرآن الكريم في تثبيت العقيدة خمس: التذكير بمراقبة الله، إثارة العقل والوجدان، رسم الصور المحببة للمؤمنين، رسم صور الكافرين المنفرة، ومناقشة الانحرافات.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-02',
    subjectId: 'islamic',
    unitHints: ['الرسالات', 'السماوية'],
    category: 'rule',
    textAr:
      'علاقة الرسالة المحمدية بالرسالات السماوية السابقة: مصدّقة ومجدّدة في الأصول (العقيدة)، مصحّحة لما طرأ عليها من تحريف، وناسخة لها في الفروع (الأحكام العملية).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-03',
    subjectId: 'islamic',
    unitHints: ['العقل'],
    category: 'exam-trap',
    textAr:
      'حدود استعمال العقل: يُستعمل في التدبر والأمور التجريبية والاجتهاد، ولا مجال له في الغيبيات المحضة والأحكام التعبدية التي لا تُعلّل بعلة معقولة.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-04',
    subjectId: 'islamic',
    unitHints: ['مقاصد'],
    category: 'rule',
    textAr:
      'ترتيب الضروريات الخمس في مقاصد الشريعة من الأهم إلى المهم: حفظ الدين، ثم النفس، ثم العقل، ثم النسل، ثم المال.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-05',
    subjectId: 'islamic',
    unitHints: ['الجريمة', 'الانحراف'],
    category: 'rule',
    textAr:
      'منهج الإسلام في محاربة الجريمة يجمع بين الوقاية (تقوية الإيمان والعبادات) والعلاج عبر العقوبات الشرعية: الحدود، القصاص والدية، والتعزير.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-06',
    subjectId: 'islamic',
    unitHints: ['المساواة'],
    category: 'rule',
    textAr:
      'في درس المساواة أمام أحكام الشريعة: تحرم الشفاعة في الحدود إذا بلغت الحاكم لما تسببه من تفشّي الظلم وهلاك المجتمعات (حديث المرأة المخزومية).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-07',
    subjectId: 'islamic',
    unitHints: ['الصحة', 'النفسية', 'الجسمية'],
    category: 'rule',
    textAr:
      'تحفظ الشريعة الصحة النفسية بالفهم الصحيح للوجود وتقوية الصلة بالله والتزكية، وتحفظ الصحة الجسمية بالوقاية والعلاج والتخفيف عبر الرخص الشرعية.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-08',
    subjectId: 'islamic',
    unitHints: ['مصادر التشريع', 'الإجماع', 'القياس', 'المصالح'],
    category: 'rule',
    textAr:
      'في مصادر التشريع: أركان القياس أربعة (الأصل، الفرع، حكم الأصل، والعلة المشتركة)، بينما المصالح المرسلة تُعمل فيما لم يرد فيه نص شرعي خاص.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-09',
    subjectId: 'islamic',
    unitHints: ['القيم', 'الوقف'],
    category: 'rule',
    textAr:
      'القيم في القرآن أربع فئات (فردية، أسرية، اجتماعية، سياسية)، والوقف هو حبس الأصل وتسبيل المنفعة بوصفه صدقة جارية ذات أثر اقتصادي واجتماعي مستدام.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-10',
    subjectId: 'islamic',
    unitHints: ['الميراث'],
    category: 'rule',
    textAr:
      'موانع الميراث السبعة مجموعة في «عش لك رزق»: عدم الاستهلال، الشك في الأسبق موتاً، اللعان، الكفر (اختلاف الدين)، الرق، الزنا، والقتل العمد.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-11',
    subjectId: 'islamic',
    unitHints: ['الربا', 'المعاملات', 'الصرف', 'المرابحة', 'التقسيط'],
    category: 'exam-trap',
    textAr:
      'فرّق بدقة: ربا الفضل هو الزيادة في أحد البدلين عند اتحاد الجنس، وربا النسيئة هو التأخير في القبض؛ وفي بيع الصرف يُشترط التقابض الفوري والتماثل عند اتحاد الجنس.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-12',
    subjectId: 'islamic',
    unitHints: ['الحرية', 'النسب', 'التبني', 'الكفالة', 'العلاقات', 'الوداع'],
    category: 'rule',
    textAr:
      'التبني محرّم لأنه يضيع الأنساب والحقوق، أما الكفالة فمستحبة مع حفظ نسب الطفل؛ والعلاقة مع غير المسلمين المسالمين تقوم على البر والقسط، وخطبة حجة الوداع أرست حفظ الدماء والأموال والأعراض.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'is-meth',
    subjectId: 'islamic',
    category: 'exam-trap',
    textAr:
      'في سؤال «استخرج من الآية»: الأحكام تبدأ بصيغ شرعية (وجوب، تحريم، استحباب، إباحة...)، أما الفوائد فتبدأ بمعانٍ توجيهية (بيان أهمية، الدعوة إلى، الحث على...).',
    priority: 9,
    sourceType: 'verified-curriculum',
    verified: true,
  },

  // =========================================================================
  // 7. التاريخ والجغرافيا (History & Geography ×2) — ALL 6 UNITS COVERED
  // =========================================================================
  {
    id: 'hg-h1',
    subjectId: 'histgeo',
    unitHints: ['الثنائية', 'القطبية', 'الحرب الباردة', 'الانفراج', 'التعايش'],
    category: 'rule',
    textAr:
      'في الحرب الباردة: ميّز بين الاستراتيجيات الاقتصادية (مشروع مارشال، منظمة الكوميكون) والعسكرية (حلف الناتو، حلف وارسو)، واضبط تواريخ الأزمات الكبرى.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'hg-h2',
    subjectId: 'histgeo',
    unitHints: ['الجزائر', 'العمل المسلح', 'الثورة', 'السيادة'],
    category: 'rule',
    textAr:
      'في الثورة الجزائرية: هجومات الشمال القسنطيني (20 أوت 1955) فكّت الحصار عن الأوراس ودوّلت القضية، ومؤتمر الصومام (20 أوت 1956) وضع الهيكلة المؤسساتية والعسكرية للثورة.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'hg-h3',
    subjectId: 'histgeo',
    unitHints: ['العالم الثالث', 'التحرر', 'الفلسطينية', 'فلسطين'],
    category: 'rule',
    textAr:
      'تباينت أساليب حركات التحرر بين الكفاح المسلح (الجزائر والفيتنام) والسياسي السلمي (الهند)، مع ضرورة ضبط محطات القضية الفلسطينية منذ قرار التقسيم 1947.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'hg-g1',
    subjectId: 'histgeo',
    unitHints: ['الاقتصاد العالمي', 'التقدم', 'التخلف', 'المبادلات'],
    category: 'rule',
    textAr:
      'في واقع الاقتصاد العالمي: صَنّف معايير التقدم والتخلف إلى اقتصادية (PIB، الدخل الفردي)، اجتماعية (IDH، أمد الحياة)، وثقافية، واذكر دور الشركات متعددة الجنسيات في تسعير البترول والقمح.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'hg-g2',
    subjectId: 'histgeo',
    unitHints: ['القوى الاقتصادية', 'الولايات المتحدة', 'الاتحاد الأوروبي', 'آسيا'],
    category: 'methodology',
    textAr:
      'عند تحليل أي قوة اقتصادية (أمريكا، الاتحاد الأوروبي، شرق وجنوب شرق آسيا)، نظّم العوامل إلى طبيعية، بشرية، وتاريخية/تنظيمية، ولا تنسَ المعيقات.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'hg-g3',
    subjectId: 'histgeo',
    unitHints: ['دول الجنوب', 'الاقتصاد الجزائري', 'البرازيل', 'الهند'],
    category: 'rule',
    textAr:
      'في اقتصاد دول الجنوب: يظل الاقتصاد الجزائري شديد الارتباط بالمحروقات مما يفرض التنويع، بينما تمثّل الهند والبرازيل تجارب تنموية صاعدة رغم التفاوت الاجتماعي.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'hg-meth-1',
    subjectId: 'histgeo',
    category: 'methodology',
    textAr:
      'في المقال التاريخي والجغرافي: التزم بالمنهجية الكاملة (مقدمة + عرض على شكل مطّات واضحة ومنظمة + خاتمة)، فالتنظيم جزء من العلامة.',
    priority: 8,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'hg-meth-2',
    subjectId: 'histgeo',
    category: 'exam-trap',
    textAr:
      'عند التوقيع على الخريطة أو رسم المنحنيات والأعمدة البيانية، لا تنسَ العناصر الأربعة: العنوان، المفتاح، المقياس، والاتجاه.',
    priority: 9,
    sourceType: 'verified-curriculum',
    verified: true,
  },

  // =========================================================================
  // 8. اللغة الفرنسية (French ×2) — ALL 3 PROJETS COVERED
  // =========================================================================
  {
    id: 'fr-p1',
    subjectId: 'french',
    unitHints: ['historique', 'Projet 1', 'التاريخي'],
    category: 'rule',
    textAr:
      "في النص التاريخي (Le texte historique): حدّد الغاية التواصلية (informer, témoigner, commémorer, dénoncer) وتأكّد هل الكاتب موضوعي أم ذاتي (مؤشرات الذاتية والموداليزاتور).",
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'fr-p2',
    subjectId: 'french',
    unitHints: ['débat', 'argumentatif', 'Projet 2'],
    category: 'rule',
    textAr:
      "في النص الحجاجي (Le débat d'idées): حدّد الأطروحة (thèse) والأطروحة المضادة (antithèse) وانتبه لروابط المعارضة مثل mais, cependant, pourtant, bien que.",
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'fr-p3',
    subjectId: 'french',
    unitHints: ['appel', 'exhortatif', 'Projet 3'],
    category: 'rule',
    textAr:
      "في نص النداء (L'appel): يمرّ بثلاث مراحل (expositive ثم argumentative ثم exhortative) ويستعمل أفعال النداء (appeler, inviter, exhorter)، الأمر، و il faut que + subjonctif.",
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'fr-meth',
    subjectId: 'french',
    category: 'methodology',
    textAr:
      "في الـ Compte Rendu Objectif (الشعب العلمية): التزم بالحياد التام، استعمل ضمير الغائب (l'auteur)، وأعد الصياغة بأسلوبك دون إبداء رأي شخصي.",
    priority: 9,
    sourceType: 'verified-curriculum',
    verified: true,
  },

  // =========================================================================
  // 9. اللغة الإنجليزية (English ×2) — ALL 4 UNITS COVERED
  // =========================================================================
  {
    id: 'en-u1-1',
    subjectId: 'english',
    unitHints: ['Ethics', 'Ill-Gotten', 'Unit 1'],
    category: 'exam-trap',
    textAr:
      "قاعدة متكررة في الباك: بعد (It's high time / It's about time + فاعل) نُصرّف الفعل دائماً في الماضي البسيط (Past Simple) رغم أن المعنى للحاضر.",
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'en-u1-2',
    subjectId: 'english',
    unitHints: ['Ethics', 'Ill-Gotten', 'Unit 1'],
    category: 'rule',
    textAr:
      'الروابط (Providing that / Provided that / As long as) تتبع الشرط من النوع الأول: Present Simple في جملة الشرط و will + stem في جواب الشرط.',
    priority: 9,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'en-u2-1',
    subjectId: 'english',
    unitHints: ['Safety', 'Advertising', 'Consumers', 'Unit 2'],
    category: 'rule',
    textAr:
      'في وحدة Safety First: فرّق بين (because + جملة كاملة) و (because of + اسم/V-ing)، وراجع قاعدة النتيجة (so + صفة + that) مقابل (such + اسم موصوف + that).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'en-u3-1',
    subjectId: 'english',
    unitHints: ['Astronomy', 'Giant Leap', 'Solar', 'Unit 3'],
    category: 'rule',
    textAr:
      'في وحدة Astronomy: تُستعمل (used for + V-ing) لوصف وظيفة أداة، و (used to + stem) لعادة في الماضي؛ واضبط الشرط Type 2 (Past Simple → would + stem) و Type 3.',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },
  {
    id: 'en-u4-1',
    subjectId: 'english',
    unitHints: ['Feelings', 'Family', 'Emotions', 'Unit 4'],
    category: 'exam-trap',
    textAr:
      'في وحدة Feelings & Emotions: الصفات المنتهية بـ (-ed) تصف شعور الشخص (bored, excited)، بينما المنتهية بـ (-ing) تصف مصدر الشعور (boring, exciting).',
    priority: 10,
    sourceType: 'verified-curriculum',
    verified: true,
  },

  // =========================================================================
  // 10. تذكيرات بوابات الإتقان والأنشطة (Mastery Gates & Activities)
  // =========================================================================
  {
    id: 'mg-01',
    masteryStage: [1],
    category: 'study-tip',
    textAr:
      'أنهيت فهم الدرس! الآن دوّن القوانين وشروط تطبيقها بيدك في ملخص قصير قبل الانتقال للتمارين.',
    priority: 7,
    sourceType: 'general-study-tip',
    verified: true,
  },
  {
    id: 'mg-02',
    masteryStage: [2],
    activity: ['exercises'],
    category: 'study-tip',
    textAr:
      'حلّ 3 تمارين على الأقل دون النظر للحل النموذجي أولاً؛ الخطأ الذي تصحّحه بنفسك يثبت في الذاكرة طويلاً.',
    priority: 7,
    sourceType: 'general-study-tip',
    verified: true,
  },
  {
    id: 'mg-03',
    activity: ['flashcards'],
    category: 'study-tip',
    textAr:
      'في البطاقات الذكية: استرجع الإجابة في ذهنك أو على ورقة قبل قلب البطاقة، ولا تضغط «سهل» إلا إذا أجبت بثقة كاملة.',
    priority: 7,
    sourceType: 'general-study-tip',
    verified: true,
  },
  {
    id: 'mg-04',
    activity: ['review'],
    category: 'study-tip',
    textAr:
      'المراجعة الفعّالة تبدأ بسدّ الثغرات: تفقّد ملاحظاتك الموسومة بـ «فخ في الباك» قبل إعادة قراءة الدرس كاملاً.',
    priority: 6,
    sourceType: 'general-study-tip',
    verified: true,
  },
];

// =========================================================================
// DETERMINISTIC OFFLINE MATCHING ENGINE
// =========================================================================
export interface ReminderContext {
  subjectId?: SubjectKey | null;
  unitTitle?: string;
  lessonTitle?: string;
  activity?: 'learn' | 'continue' | 'review' | 'exercises' | 'flashcards' | 'free-focus';
  masteryCount?: number; // 0, 1, 2, or 3
  userTaggedNotes?: Array<{ id: string; text: string; tag: string }>;
  recentIds?: string[];
  customReminders?: StudyReminder[];
  allowedCategories?: ReminderCategory[];
}

export function getContextualReminders(ctx: ReminderContext): StudyReminder[] {
  const haystack = `${ctx.unitTitle ?? ''} ${ctx.lessonTitle ?? ''}`.toLowerCase();
  const recentSet = new Set(ctx.recentIds ?? []);
  const allowedSet =
    ctx.allowedCategories && ctx.allowedCategories.length > 0
      ? new Set<ReminderCategory>(ctx.allowedCategories)
      : null;

  // Convert user's tagged lesson notes ("قانون مهم" / "فخ في الباك") into live reminders
  const noteReminders: StudyReminder[] = (ctx.userTaggedNotes ?? []).map((n) => ({
    id: `note-${n.id}`,
    subjectId: ctx.subjectId ?? undefined,
    category: n.tag === 'فخ في الباك' ? 'exam-trap' : 'rule',
    textAr: n.text,
    priority: 11,
    sourceType: 'personal-note',
    verified: true,
  }));

  const pool = [...noteReminders, ...(ctx.customReminders ?? []), ...STUDY_REMINDERS_3AS];

  const scored = pool
    .filter((r) => !allowedSet || allowedSet.has(r.category))
    .map((r) => {
      let score = 0;

      // 1. Subject match (exclude other subjects when a subject is active)
      if (ctx.subjectId && r.subjectId === ctx.subjectId) {
        score += 50;
      } else if (r.subjectId && ctx.subjectId && r.subjectId !== ctx.subjectId) {
        return { r, score: -1 };
      }

      // 2. Exact unit / lesson keyword match (highest rank: 50 + 60 + priority >= 119)
      if (r.unitHints?.length && haystack) {
        const hit = r.unitHints.some((hint) => haystack.includes(hint.toLowerCase()));
        if (hit) score += 60;
      }

      // 3. User's tagged note ("قانون مهم" / "فخ في الباك"): placed right AFTER unit-matched rules
      //    (50 + 55 + 11 = 116 < 119..120 unit match, > 58..59 methodology & custom reminders)
      if (r.sourceType === 'personal-note') {
        score += 55;
      }

      // 4. Activity or mastery-gate match
      if (ctx.activity && r.activity?.includes(ctx.activity)) score += 25;
      if (
        typeof ctx.masteryCount === 'number' &&
        r.masteryStage?.includes(ctx.masteryCount)
      ) {
        score += 20;
      }

      score += r.priority;

      // Penalize recently shown items so rotation feels fresh
      if (recentSet.has(r.id)) score -= 40;

      return { r, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((item) => item.r);
}
