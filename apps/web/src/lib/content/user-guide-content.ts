import type { SupportedLocale } from '@pms/shared';

export interface GuideStepItem {
  title: string;
  detail: string;
}

export interface GuideChapter {
  number: string;
  id: string;
  title: string;
  summary: string;
  steps: readonly GuideStepItem[];
  tipTitle: string;
  tipBody: string;
}

export interface GuideStatusRow {
  badge: string;
  meaning: string;
  action: string;
  tone: 'emerald' | 'amber' | 'crimson' | 'neutral';
}

export interface GuideFormulaRow {
  metric: string;
  formula: string;
  note: string;
}

export interface UserGuideContent {
  toolbar: {
    backHome: string;
    openApp: string;
    switchLangLabel: string;
    switchLangHref: string;
    downloadPdf: string;
    downloadPdfHref: string;
    printButton: string;
  };
  cover: {
    eyebrow: string;
    title: string;
    subtitle: string;
    metaVersion: string;
    metaAudience: string;
    metaRegion: string;
    tocTitle: string;
  };
  workflowDiagramTitle: string;
  workflowDiagramSteps: readonly {
    step: string;
    label: string;
    note: string;
  }[];
  chapters: readonly GuideChapter[];
  statusGlossaryTitle: string;
  statusGlossarySubtitle: string;
  statusColBadge: string;
  statusColMeaning: string;
  statusColAction: string;
  statuses: readonly GuideStatusRow[];
  formulasTitle: string;
  formulasSubtitle: string;
  formulaColMetric: string;
  formulaColFormula: string;
  formulaColNote: string;
  formulas: readonly GuideFormulaRow[];
  faqTitle: string;
  faqs: readonly { q: string; a: string }[];
  footerNote: string;
}

export const USER_GUIDE_CONTENT: Record<SupportedLocale, UserGuideContent> = {
  ar: {
    toolbar: {
      backHome: 'العودة للرئيسية',
      openApp: 'لوحة التحكم',
      switchLangLabel: 'English Version',
      switchLangHref: '/guide?lang=en',
      downloadPdf: 'تحميل نسخة PDF جاهزة',
      downloadPdfHref: '/docs/eirady-user-guide-ar.pdf',
      printButton: 'طباعة / حفظ PDF',
    },
    cover: {
      eyebrow: 'دليل الاستخدام الرسمي لمنصة إيرادي (Eirady)',
      title: 'دليل المالك لإدارة العقارات وتحصيل الإيجارات بدقة محاسبية',
      subtitle:
        'مرجع عملي شامل يوضح خطوة بخطوة كيفية تسجيل العقارات والوحدات، تفعيل عقود الإيجار، متابعة جداول الاستحقاق، تحصيل الدفعات عبر النقدي أو إنستاباي أو التحويل البنكي، عزل مبالغ التأمين، واستخراج التقارير المالية.',
      metaVersion: 'الإصدار 1.0 — دليل المستخدم النهائي',
      metaAudience: 'لملاك العقارات وأصحاب المحافظ الإيجارية في مصر',
      metaRegion: 'إدارة العقارات والعقود وتحصيل الإيجارات في مصر',
      tocTitle: 'محتويات الدليل',
    },
    workflowDiagramTitle: 'خارطة العمل القياسية في إيرادي (من التأسيس حتى صافي الربح)',
    workflowDiagramSteps: [
      { step: '1', label: 'العقار والوحدات', note: 'تأسيس الأصول' },
      { step: '2', label: 'المستأجر والعقد', note: 'تفعيل ومنع تداخل' },
      { step: '3', label: 'جداول الاستحقاق', note: 'توليد شهري تلقائي' },
      { step: '4', label: 'التحصيل والإيصال', note: 'FIFO / يدوي + PDF' },
      { step: '5', label: 'المصروفات والتقارير', note: 'صافي التدفق وExcel' },
    ],
    chapters: [
      {
        number: '01',
        id: 'chapter-1',
        title: 'البدء السريع وإعداد حساب المالك',
        summary:
          'تبدأ رحلتك بإنشاء حساب مالك مستقل تماماً (مع عزل كامل لبياناتك عن أي مستخدم آخر) وضبط اللغة والمظهر المناسبين لعملك اليومي.',
        steps: [
          {
            title: 'إنشاء الحساب أو تسجيل الدخول',
            detail:
              'من الصفحة الرئيسية اضغط على "ابدأ مجاناً وأنشئ حسابك" (/register)، وأدخل الاسم الكامل، البريد الإلكتروني، رقم الهاتف (موبايل / واتساب)، وكلمة مرور قوية.',
          },
          {
            title: 'التبديل بين العربية والإنجليزية والمظهر',
            detail:
              'يمكنك التبديل الفوري بين الواجهة العربية (RTL) والإنجليزية (LTR) وبين الوضع النهاري والليلي من الشريط العلوي، كما يمكنك حفظ تفضيلاتك بشكل دائم من صفحة "الإعدادات".',
          },
          {
            title: 'دقة الحسابات والمبالغ',
            detail:
              'تُعرض جميع المبالغ بالجنيه المصري بدقة كاملة دون أخطاء تقريب، وتُحسب تواريخ الاستحقاق والتأخير تلقائياً كل يوم.',
          },
        ],
        tipTitle: 'نصيحة أمان',
        tipBody:
          'تُحفظ جلسة الدخول عبر ملفات تعريف ارتباط آمنة (HttpOnly) مع تجديد تلقائي لرموز الجلسة. يمكنك تغيير كلمة المرور في أي وقت من صفحة الإعدادات.',
      },
      {
        number: '02',
        id: 'chapter-2',
        title: 'بناء المحفظة العقارية: العقارات والوحدات',
        summary:
          'ينظم إيرادي أملاكك في مستويين واضحين: "العقار" (مثل عمارة سكنية أو فيلا أو برج تجاري) و"الوحدات" التابعة له (شقق، محلات، مكاتب، مخازن).',
        steps: [
          {
            title: 'إضافة عقار جديد',
            detail:
              'انتقل إلى قسم "العقارات" واضغط "إضافة عقار جديد". أدخل اسم العقار، نوعه، العنوان، المدينة/المحافظة، والحي. يمكنك فتح صفحة العقار لاحقاً لمتابعة ملخصه المالي الشهري.',
          },
          {
            title: 'تسجيل الوحدات الإيجارية',
            detail:
              'من قسم "الوحدات" اضغط "إضافة وحدة إيجارية"، اختر العقار التابع، وحدد رقم/كود الوحدة، الدور، نوع الوحدة، والمساحة بالمتر المربع.',
          },
          {
            title: 'الفرق بين الحالة الإدارية وحالة الإشغال',
            detail:
              'الحالة الإدارية (نشطة / تحت الصيانة / مؤرشفة) تتحكم أنت بها يدوياً. أما حالة الإشغال (مشغولة / شاغرة) فلا تُعدَّل يدوياً أبداً، بل تُحسب تلقائياً بناءً على وجود عقد نشط سارٍ اليوم.',
          },
        ],
        tipTitle: 'لماذا يُحسب الإشغال تلقائياً؟',
        tipBody:
          'منع التعديل اليدوي لحالة الإشغال يضمن تطابق نسبة الإشغال في لوحة التحكم بنسبة 100% مع عقودك الفعلية دون أي نسيان عند انتهاء أو بدء أي عقد.',
      },
      {
        number: '03',
        id: 'chapter-3',
        title: 'المستأجرون وتفعيل عقود الإيجار',
        summary:
          'العقد هو المحرك الأساسي في إيرادي: بمجرد تفعيل عقد إيجار، يربط النظام المستأجر بالوحدة ويبدأ توليد الأقساط الشهرية تلقائياً.',
        steps: [
          {
            title: 'تسجيل بيانات المستأجر',
            detail:
              'من قسم "المستأجرون" أضف الاسم الكامل، رقم الهاتف (يُستخدم لاحقاً لمشاركة إيصالات واتساب مباشرة)، البريد الإلكتروني (اختياري)، وأي ملاحظات.',
          },
          {
            title: 'إنشاء عقد إيجار (مسودة أو نشط)',
            detail:
              'من قسم "عقود الإيجار" اضغط "إنشاء عقد إيجار". اختر العقار والوحدة والمستأجر، حدد تاريخ البداية والنهاية (أو استخدم أزرار المدة السريعة: 6 أشهر، سنة، سنتين، 3 سنوات)، الإيجار الشهري، يوم الاستحقاق (1 إلى 31)، ومبلغ التأمين المتفق عليه.',
          },
          {
            title: 'إرفاق صورة العقد الموقع',
            detail:
              'يمكنك رفع نسخة PDF أو صورة واضحة للعقد الموقع (حتى 10 ميجابايت) للرجوع إليها في أي وقت من صفحة تفاصيل العقد.',
          },
          {
            title: 'تفعيل العقد وتوليد الأقساط',
            detail:
              'إذا اخترت "إنشاء وتفعيل العقد" تُولَّد جميع الأقساط الشهرية فوراً. كما يرفض النظام تلقائياً أي عقد نشط تتداخل تواريخه مع عقد نشط آخر على نفس الوحدة.',
          },
        ],
        tipTitle: 'قاعدة أيام نهاية الشهر (29 – 31)',
        tipBody:
          'إذا حددت يوم الاستحقاق 31، يضبط النظام تاريخ الاستحقاق تلقائياً لآخر يوم صالح في الشهور القصيرة (مثل 28 أو 29 فبراير، و30 أبريل).',
      },
      {
        number: '04',
        id: 'chapter-4',
        title: 'إدارة العقود النشطة: زيادة الإيجار، التأمين، والإنهاء المبكر',
        summary:
          'تتعامل صفحة تفاصيل العقد مع كل التغييرات الواقعية أثناء سريان العقد دون تشويه الحسابات التاريخية.',
        steps: [
          {
            title: 'تعديل الإيجار المستقبلي (Rent Amendment)',
            detail:
              'عند تطبيق زيادة سنوية، لا تعدّل الإيجار القديم عشوائياً. اضغط "تعديل الإيجار" وحدد تاريخ بداية الفترة الساري منها السعر الجديد، القيمة الجديدة، وسبب التعديل. الأقساط القديمة والمسددة تبقى كما هي، وتُحدّث الأقساط المستقبلية غير المسددة فقط.',
          },
          {
            title: 'دفتر التأمين المعزول (Security Deposit Ledger)',
            detail:
              'من قسم التأمين داخل صفحة العقد، اضغط "تسجيل حركة تأمين" لتوثيق (تحصيل تأمين / خصم تلفيات أو متأخرات / استرداد تأمين). يُعرض الرصيد المحفوظ حالياً بوضوح دون أن يختلط بإيراد الإيجار.',
          },
          {
            title: 'الإنهاء المبكر للعقد (Early Termination)',
            detail:
              'إذا أخلى المستأجر الوحدة قبل نهاية العقد، اضغط "إنهاء مبكر" وحدد تاريخ الإنهاء وسببه. يحفظ النظام كافة الأقساط السابقة والمسددة ويحوّل الأقساط المستقبلية غير المسددة بعد تاريخ الإنهاء إلى حالة "ملغى (VOIDED)".',
          },
        ],
        tipTitle: 'قاعدة ذهبية للتأمين',
        tipBody:
          'مبالغ التأمين لا تُحتسب أبداً ضمن "الإيجار المحصل" أو "صافي التدفق النقدي" لأنها أمانة مستردة للمستأجر وليست ربحاً إيجارياً.',
      },
      {
        number: '05',
        id: 'chapter-5',
        title: 'متابعة جداول الاستحقاق ومركز التنبيهات',
        summary:
          'يمنحك قسم "جدول الاستحقاقات" رؤية موحدة لكل قسط على مستوى جميع عقاراتك مع تحديث تلقائي لحالة السداد.',
        steps: [
          {
            title: 'التصفية السريعة للمتأخرات',
            detail:
              'استخدم خيار "المتأخرات فقط" لعرض كافة الأقساط المتأخرة، بما فيها المتبقي غير المسدد من الأقساط المدفوعة جزئياً التي تجاوزت تاريخ استحقاقها.',
          },
          {
            title: 'التعديل المضبوط أو إلغاء قسط غير مسدد',
            detail:
              'يمكنك تعديل تاريخ استحقاق أو مبلغ قسط محدد أو إلغاء قسط غير مخصص له أي دفعة مع إلزام إدخال سبب تدقيق يوثق العملية.',
          },
          {
            title: 'استخدام مركز التنبيهات اليومي',
            detail:
              'يفحص النظام كل صباح الأقساط القريبة والمستحقة اليوم والمتأخرة وينشئ تنبيهات في أيقونة الجرس بأعلى الشاشة، كما يمكنك الضغط على "فحص التنبيهات" يدوياً في أي وقت.',
          },
        ],
        tipTitle: 'متابعة يومية في 30 ثانية',
        tipBody:
          'ابدأ يومك بقائمة "المتأخرات" وقائمة "الاستحقاقات القادمة (30 يوماً)" في لوحة التحكم واضغط مباشرة على زر "تحصيل" بجوار أي قسط.',
      },
      {
        number: '06',
        id: 'chapter-6',
        title: 'تسجيل المدفوعات، التخصيص (FIFO / يدوي)، والإيصالات',
        summary:
          'القلب المالي للمنصة: تسجيل كل مبلغ مستلم من المستأجر وربطه بالأقساط بدقة وإصدار إيصال فوري.',
        steps: [
          {
            title: 'تسجيل دفعة إيجار جديدة',
            detail:
              'من قسم "المدفوعات" اضغط "تسجيل دفعة"، اختر العقد، وأدخل المبلغ المستلم، التاريخ، طريقة الدفع (نقدي / إنستاباي / تحويل بنكي / أخرى)، ورقم المرجع. يمكنك إرفاق لقطة شاشة لتحويل إنستاباي أو إيصال البنك.',
          },
          {
            title: 'اختيار استراتيجية التخصيص',
            detail:
              'التخصيص التلقائي (FIFO — الأقدم استحقاقاً أولاً) هو الخيار الافتراضي والموصى به. أما التخصيص اليدوي فيسمح لك بتحديد المبلغ المخصص لكل قسط بنفسك.',
          },
          {
            title: 'إدارة الرصيد المقدم (Unallocated Credit)',
            detail:
              'إذا دفع المستأجر مبلغاً يزيد عن الأقساط المستحقة حالياً، يُحفظ الفائض تلقائياً كـ "رصيد مقدم" على نفس العقد ويمكنك الضغط على "تخصيص الرصيد" لاحقاً لسداد الأقساط الجديدة.',
          },
          {
            title: 'طباعة الإيصال ومشاركته عبر واتساب',
            detail:
              'اضغط "الإيصال" بجوار أي دفعة لفتح سند تحصيل رسمي يوضح الأقساط المسددة ورقم المرجع. يمكنك طباعته كملف A4 PDF أو الضغط على "إرسال عبر واتساب" أو "نسخ ملخص واتساب".',
          },
        ],
        tipTitle: 'منع التكرار بالخطأ',
        tipBody:
          'يدعم النظام مفاتيح عدم التكرار وقفل الصفوف داخل قاعدة البيانات، مما يمنع تسجيل نفس الدفعة مرتين عند ضعف اتصال الإنترنت.',
      },
      {
        number: '07',
        id: 'chapter-7',
        title: 'تسجيل المصروفات وآلية العكس المحاسبي (Reversals)',
        summary:
          'حساب الربحية الحقيقية يتطلب تسجيل كافة المصروفات التشغيلية، كما يتطلب تصحيح الأخطاء دون طمس سجل المراجعة.',
        steps: [
          {
            title: 'تسجيل مصروف على العقار أو الوحدة',
            detail:
              'من قسم "المصروفات" اضغط "تسجيل مصروف". اختر العقار، واترك خانة الوحدة فارغة إذا كان المصروف يخص العمارة بالكامل (مثل صيانة المصعد أو نظافة السلم) أو اختر وحدة محددة.',
          },
          {
            title: 'التصنيف وإرفاق الفاتورة',
            detail:
              'اختر التصنيف المناسب (صيانة، إصلاحات، مرافق، نظافة وأمن، رسوم عقار واتحاد ملاك، ضرائب ورسوم حكومية، أخرى)، وأضف اسم الفني أو المورد وصورة الفاتورة.',
          },
          {
            title: 'تصحيح خطأ عبر عكس القيد (Reverse)',
            detail:
              'لا توجد خاصية حذف نهائي للدفعات أو المصروفات المعتمدة. لتصحيح قيد خاطئ اضغط "عكس الدفعة" أو "عكس المصروف" واكتب السبب؛ سيُستبعد المبلغ فوراً من الإحصائيات وتُعاد الأرصدة المتأثرة كما كانت.',
          },
        ],
        tipTitle: 'سجل تدقيق دائم',
        tipBody:
          'كل عملية إنشاء أو تعديل إيجار أو تخصيص أو عكس قيد تُسجل تلقائياً في سجل التدقيق (AuditLog) لحماية حق المالك والمستأجر.',
      },
      {
        number: '08',
        id: 'chapter-8',
        title: 'لوحة التحكم المالية والتقارير الستة وتصدير Excel',
        summary:
          'ترجمة كل حركة مسجلة إلى مؤشرات فورية وتقارير قابلة للمشاركة مع المحاسب أو الشركاء.',
        steps: [
          {
            title: 'قراءة لوحة التحكم المالية',
            detail:
              'اختر الفترة الزمنية (الشهر الحالي، الشهر الماضي، الربع الحالي، منذ بداية العام، أو فترة مخصصة) وعقاراً محدداً أو جميع العقارات لمتابعة الإيجار المتوقع، المحصل، المتأخر، المصروفات، صافي التدفق، ونسبة التحصيل.',
          },
          {
            title: 'التنقل بين التقارير الستة',
            detail:
              'في صفحة "التقارير المالية" ستجد 6 تبويبات: تحصيل الإيجار، الأرصدة المستحقة، الإيجار المتأخر، المصروفات، ربحية العقار، والتدفق النقدي الشهري.',
          },
          {
            title: 'التصدير إلى Excel (.xlsx) وCSV',
            detail:
              'اضغط "تصدير Excel (.xlsx)" للحصول على ملف منسّق جاهز للطباعة باتجاه RTL، أو "تصدير CSV" بترميز UTF-8 BOM الذي يفتح باللغة العربية السليمة مباشرة في Microsoft Excel على Windows.',
          },
        ],
        tipTitle: 'مراجعة شهرية موصى بها',
        tipBody:
          'في اليوم الخامس من كل شهر، افتح تقرير "الإيجار المتأخر" وتقرير "ربحية العقار" وصدّر نسخة Excel للأرشفة الشهرية.',
      },
    ],
    statusGlossaryTitle: 'دليل حالات أقساط الإيجار (المرجع السريع)',
    statusGlossarySubtitle:
      'يستخدم إيرادي ألواناً وأيقونات ونصوصاً صريحة لتمييز حالة كل قسط شهري بدقة:',
    statusColBadge: 'الحالة',
    statusColMeaning: 'المعنى المحاسبي الدقيق',
    statusColAction: 'الإجراء الموصى به',
    statuses: [
      {
        badge: 'مسدد بالكامل (PAID)',
        meaning: 'تم تخصيص دفعات معتمدة تساوي كامل مبلغ القسط المستحق.',
        action: 'لا يوجد إجراء مطلوب — يمكنك طباعة الإيصال عند الحاجة.',
        tone: 'emerald',
      },
      {
        badge: 'مسدد جزئياً (PARTIALLY_PAID)',
        meaning: 'سُدد جزء من القسط وما زال هناك متبقٍ غير مسدد (ويُحسب المتبقي متأخراً إذا مر تاريخ الاستحقاق).',
        action: 'تابع المستأجر لسداد المتبقي وسجل الدفعة التالية.',
        tone: 'amber',
      },
      {
        badge: 'مستحق اليوم (DUE)',
        meaning: 'تاريخ استحقاق القسط يوافق اليوم ولم يُسدد بعد.',
        action: 'ذكّر المستأجر بموعد السداد اليوم.',
        tone: 'amber',
      },
      {
        badge: 'متأخر (OVERDUE)',
        meaning: 'تجاوز القسط تاريخ استحقاقه ولم يُسدد بعد.',
        action: 'تواصل مع المستأجر فوراً أو راجع تقرير الإيجار المتأخر.',
        tone: 'crimson',
      },
      {
        badge: 'قادم (UPCOMING)',
        meaning: 'قسط مستقبلي لم يحن تاريخ استحقاقه بعد.',
        action: 'لا يوجد إجراء حالياً — يُقبل سداد مقدم عليه كرصيد.',
        tone: 'neutral',
      },
      {
        badge: 'ملغى (VOIDED)',
        meaning: 'قسط مستقبلي غير مسدد تم إلغاؤه بسبب إنهاء مبكر للعقد أو إلغاء مضبوط.',
        action: 'مُستبعد من الإيجار المتوقع والمستحقات مع بقاء أثره للتدقيق.',
        tone: 'neutral',
      },
    ],
    formulasTitle: 'المعادلات المالية المعتمدة في لوحة التحكم والتقارير',
    formulasSubtitle:
      'كل مؤشر في إيرادي مبني على معادلة رياضية واضحة بتاريخ أساس محدد:',
    formulaColMetric: 'المؤشر المالي',
    formulaColFormula: 'معادلة الاحتساب',
    formulaColNote: 'ملاحظة محاسبية',
    formulas: [
      {
        metric: 'الإيجار المتوقع (لفترة)',
        formula: 'مجموع (مبلغ القسط) للأقساط غير الملغاة التي يقع تاريخ استحقاقها ضمن الفترة',
        note: 'أساس الاستحقاق التعاقدي',
      },
      {
        metric: 'الإيجار المحصل (لفترة)',
        formula: 'مجموع (الدفعات المعتمدة POSTED) التي يقع تاريخ دفعها ضمن الفترة',
        note: 'أساس نقدي — يستبعد التأمين والدفعات المعكوسة',
      },
      {
        metric: 'المستحق غير المحصل',
        formula: 'مجموع (مبلغ القسط − التخصيصات الصالحة) للأقساط المستحقة حتى اليوم',
        note: 'لا يقل أبداً عن 0.00 ج.م',
      },
      {
        metric: 'صافي التدفق النقدي',
        formula: 'الإيجار المحصل خلال الفترة − إجمالي المصروفات المعتمدة خلال الفترة',
        note: 'يمثل الفائض أو العجز النقدي الفعلي للعقار',
      },
      {
        metric: 'نسبة التحصيل',
        formula: '(المخصص على أقساط الفترة ÷ الإيجار المتوقع للفترة) × 100',
        note: 'تُعرض بأمان 0% إذا كان المتوقع صفراً',
      },
    ],
    faqTitle: 'أسئلة شائعة للملاك الجدد',
    faqs: [
      {
        q: 'هل يمكنني تسجيل دفعة لثلاثة أشهر مقدماً مرة واحدة؟',
        a: 'نعم. سجّل إجمالي المبلغ في دفعة واحدة مع التخصيص التلقائي FIFO؛ سيسدد النظام الأقساط المستحقة أولاً ويحفظ الباقي كرصيد مقدم على نفس العقد لتخصيصه على الشهور القادمة.',
      },
      {
        q: 'لماذا لا أستطيع حذف دفعة سجلتها بالخطأ؟',
        a: 'لحماية دقة دفترك المالي، يمنع إيرادي الحذف النهائي. استخدم زر "عكس الدفعة" واذكر السبب، فينعكس الأثر المالي فوراً وتبقى عملية التصحيح موثّقة في السجل.',
      },
      {
        q: 'هل يظهر التأمين الذي استلمته من المستأجر ضمن الإيجار المحصل؟',
        a: 'لا. سجّل التأمين من قسم "دفتر التأمين" داخل صفحة العقد حتى يظل معزولاً عن الإيراد الشهري وصافي التدفق النقدي.',
      },
    ],
    footerNote:
      'إيرادي (Eirady) — منصة الإدارة المالية الاحترافية للأملاك الإيجارية في مصر • دليل المستخدم النهائي v1.0',
  },
  en: {
    toolbar: {
      backHome: 'Back to Home',
      openApp: 'Open Dashboard',
      switchLangLabel: 'النسخة العربية',
      switchLangHref: '/guide?lang=ar',
      downloadPdf: 'Download Ready PDF',
      downloadPdfHref: '/docs/eirady-user-guide-en.pdf',
      printButton: 'Print / Save PDF',
    },
    cover: {
      eyebrow: 'Official Eirady (إيرادي) End-User Handbook',
      title: 'The Landlord’s Complete Guide to Financial-First Property Management',
      subtitle:
        'A practical step-by-step manual covering portfolio setup, overlap-proof lease activation, automated rent schedules, Cash/InstaPay/Bank payment collection, isolated security deposits, audited reversals, and Excel/CSV financial reporting.',
      metaVersion: 'Version 1.0 — End-User Guide',
      metaAudience: 'For individual landlords & small property portfolios in Egypt',
      metaRegion: 'Built for rental properties & landlords in Egypt',
      tocTitle: 'Table of Contents',
    },
    workflowDiagramTitle: 'Standard Eirady Operational Flow (Setup to Net Cash Flow)',
    workflowDiagramSteps: [
      { step: '1', label: 'Properties & Units', note: 'Structure assets' },
      { step: '2', label: 'Tenant & Lease', note: 'Activate overlap-free' },
      { step: '3', label: 'Rent Schedules', note: 'Auto monthly dues' },
      { step: '4', label: 'Payments & Receipts', note: 'FIFO / Manual + PDF' },
      { step: '5', label: 'Expenses & Reports', note: 'Net Cash Flow + XLSX' },
    ],
    chapters: [
      {
        number: '01',
        id: 'chapter-1',
        title: 'Quick Start & Landlord Account Setup',
        summary:
          'Get started by creating an isolated landlord workspace and choosing your preferred interface language and theme.',
        steps: [
          {
            title: 'Create your account or sign in',
            detail:
              'Click "Create free landlord account" (/register) from the homepage. Enter your full name, email address, mobile/WhatsApp number, and a strong password.',
          },
          {
            title: 'Switch between Arabic (RTL), English (LTR) & Dark/Light Mode',
            detail:
              'Use the top-bar Language Switcher and Theme Toggle anytime. Updating your language while signed in also saves your preference automatically in Account Settings.',
          },
          {
            title: 'Accurate Rent & Balance Math',
            detail:
              'All amounts are tracked in Egyptian Pounds with exact decimal accuracy, and due dates and overdue alerts update automatically every day.',
          },
        ],
        tipTitle: 'Security Note',
        tipBody:
          'Sessions use HttpOnly cookies with rotating refresh tokens. Every record in your workspace is strictly isolated to your landlord account.',
      },
      {
        number: '02',
        id: 'chapter-2',
        title: 'Building Your Portfolio: Properties & Units',
        summary:
          'Eirady organizes real estate into two clear levels: parent Properties (buildings, villas, commercial blocks) and individual Rental Units.',
        steps: [
          {
            title: 'Add a Property',
            detail:
              'Open Properties and click "Add Property". Provide the property name, type (Residential Building, Apartment, Villa, Commercial, Mixed Use), street address, city/governorate, and district.',
          },
          {
            title: 'Register Units under the Property',
            detail:
              'Open Units and click "Add Unit". Select the parent property, enter unit number/code (e.g., 302 or Shop-A), floor, unit type, and area in square meters.',
          },
          {
            title: 'Administrative Status vs. Derived Occupancy',
            detail:
              'You control Administrative Status (Active, Under Maintenance, Archived). Occupancy (Occupied vs. Vacant) is never toggled manually — it is derived automatically from whether an ACTIVE lease covers today in Cairo.',
          },
        ],
        tipTitle: 'Why occupancy is derived automatically',
        tipBody:
          'Because occupancy comes directly from active lease dates, your dashboard occupancy rate can never drift out of sync with reality.',
      },
      {
        number: '03',
        id: 'chapter-3',
        title: 'Registering Tenants & Activating Leases',
        summary:
          'Leases are the operational core of Eirady: activating a lease links a tenant to a unit and automatically creates monthly rent schedules.',
        steps: [
          {
            title: 'Create a Tenant profile',
            detail:
              'Go to Tenants and click "Add Tenant". Enter full name, phone number (used to launch one-click WhatsApp receipt sharing), optional email, and notes.',
          },
          {
            title: 'Create a Draft or Active Lease',
            detail:
              'Go to Leases and click "Create Lease". Pick Property, Unit, and Tenant; set Start & End dates (or use 6m / 1y / 2y / 3y presets), Monthly Rent in EGP, Monthly Due Day (1–31), and Agreed Security Deposit.',
          },
          {
            title: 'Attach the Signed Contract',
            detail:
              'Upload a scanned PDF or clear photo (JPG/PNG/WEBP up to 10 MB) of the signed lease so it is always available on the lease detail page.',
          },
          {
            title: 'Activate & Generate Schedules',
            detail:
              'Choosing "Create & Activate Lease" immediately generates monthly rent obligations. PostgreSQL constraints prevent activating two overlapping leases on the same unit.',
          },
        ],
        tipTitle: 'Month-End Due Day Clamping (29–31)',
        tipBody:
          'If a lease uses due day 31, Eirady automatically clamps shorter months to their last valid calendar day (e.g., Feb 28/29 and Apr 30).',
      },
      {
        number: '04',
        id: 'chapter-4',
        title: 'Managing Active Leases: Amendments, Deposits & Early Termination',
        summary:
          'Handle real-world mid-contract changes cleanly from the Lease Detail page without corrupting historical accounting.',
        steps: [
          {
            title: 'Apply a Future Rent Amendment',
            detail:
              'For annual rent escalations, click "Amend Rent" on the lease page. Choose the effective starting period, new monthly rent, and required audit reason. Past and allocated schedules remain untouched; only future unallocated schedules update.',
          },
          {
            title: 'Track Security Deposits Separately',
            detail:
              'In the Security Deposit Ledger section of the lease, click "Record Deposit Entry" to log Collection, Damage/Arrears Deduction, or Refund transactions. Eirady calculates the Currently Held Balance automatically.',
          },
          {
            title: 'Terminate a Lease Early',
            detail:
              'If a tenant moves out early, click "Terminate Early", enter the effective termination date and reason. Historical and paid schedules are preserved while future unallocated schedules after the termination date are marked VOIDED.',
          },
        ],
        tipTitle: 'Golden Rule for Security Deposits',
        tipBody:
          'Deposit transactions never inflate Collected Rent, Collection Rate, or Net Cash Flow — they remain isolated custodial liabilities.',
      },
      {
        number: '05',
        id: 'chapter-5',
        title: 'Monitoring Monthly Rent Schedules & Daily Alerts',
        summary:
          'The Rent Schedules screen gives you a portfolio-wide ledger of every contractual rent obligation and its exact unpaid balance.',
        steps: [
          {
            title: 'Filter Overdue Arrears Instantly',
            detail:
              'Toggle "Overdue arrears only" to isolate every past-due schedule, including the unpaid remainder on partially paid past-due schedules.',
          },
          {
            title: 'Controlled Schedule Corrections & Voiding',
            detail:
              'Adjust a due date or amount due (or void an unallocated schedule) using the row actions — every change requires an explicit audit reason.',
          },
          {
            title: 'Daily 07:00 Cairo Notification Center',
            detail:
              'Every morning, the system checks your leases for upcoming, due-today, and overdue rent and posts alerts to the header bell icon. You can also check alerts manually anytime.',
          },
        ],
        tipTitle: '30-Second Daily Routine',
        tipBody:
          'Open the Dashboard each morning to inspect the Overdue Rent Queue and Upcoming Obligations (Next 30 Days), then click "Collect" directly beside any schedule.',
      },
      {
        number: '06',
        id: 'chapter-6',
        title: 'Recording Rent Payments, Advance Credit & Official Receipts',
        summary:
          'Log received rent, allocate it to schedules automatically or manually, and share verified receipts with tenants.',
        steps: [
          {
            title: 'Record a Rent Payment',
            detail:
              'Open Payments and click "Record Payment". Select the lease, enter amount received (EGP), payment date, method (Cash, InstaPay, Bank Transfer, Other), reference number, and optional transfer screenshot/PDF.',
          },
          {
            title: 'Choose FIFO or Manual Allocation',
            detail:
              'Automatic FIFO (Oldest Due First) settles the oldest unpaid or partial schedules in chronological order. Manual Selection lets you assign exact amounts to specific schedules.',
          },
          {
            title: 'Use Unallocated Lease Credit',
            detail:
              'Any overpayment stays on that lease as Unallocated Credit. Later, click "Allocate Credit" on the payment row to apply that credit to newly due schedules on the same lease.',
          },
          {
            title: 'Print A4 PDF Receipts & Share on WhatsApp',
            detail:
              'Click "Receipt" on any payment to open the formal voucher showing settled schedules and proof attachments. Click "Print / Save PDF", "Copy WhatsApp Summary", or "Send via WhatsApp".',
          },
        ],
        tipTitle: 'Concurrency & Retry Protection',
        tipBody:
          'Payments use idempotency keys and PostgreSQL row-level locking so weak mobile connections never double-allocate a schedule.',
      },
      {
        number: '07',
        id: 'chapter-7',
        title: 'Tracking Property/Unit Expenses & Audited Reversals',
        summary:
          'Measure true property yield by capturing every operating expense and correcting mistakes through append-only reversals.',
        steps: [
          {
            title: 'Record an Expense',
            detail:
              'Open Expenses and click "Record Expense". Select the property, optionally select a specific unit (or leave blank for whole-property costs like elevator servicing), pick a category, and enter amount, date, payment method, and vendor.',
          },
          {
            title: 'Attach Vendor Invoices',
            detail:
              'Upload a PDF invoice or photo of the technician’s receipt so every cost line item is backed by evidence.',
          },
          {
            title: 'Correct Mistakes with Reversals',
            detail:
              'Posted payments and expenses are never hard-deleted. Click "Reverse Payment" or "Reverse Expense" and provide a mandatory reason — totals update immediately and affected schedules restore their unpaid balance.',
          },
        ],
        tipTitle: 'Full Audit Trail',
        tipBody:
          'Every creation, allocation, rent amendment, and reversal writes an immutable AuditLog entry inside the same database transaction.',
      },
      {
        number: '08',
        id: 'chapter-8',
        title: 'Financial Dashboard & Exporting the 6 Reports',
        summary:
          'Turn daily rent and expense entries into clear portfolio KPIs and shareable Excel/CSV statements.',
        steps: [
          {
            title: 'Analyze Dashboard KPIs & Charts',
            detail:
              'Filter by This Month, Last Month, This Quarter, Year to Date, or Custom range (and by specific property) to inspect Expected Rent, Collected Rent, Outstanding, Overdue, Expenses, Net Cash Flow, and Collection Rate.',
          },
          {
            title: 'Explore All 6 Financial Reports',
            detail:
              'Open Financial Reports to switch between Rent Collection, Outstanding Balances, Overdue Rent, Expenses, Property Profitability, and Monthly Cash Flow.',
          },
          {
            title: 'Export to Excel (.xlsx) or CSV',
            detail:
              'Click "Export Excel (.xlsx)" for styled workbooks or "Export CSV" for UTF-8 BOM spreadsheets that open cleanly with Arabic and English characters in Microsoft Excel.',
          },
        ],
        tipTitle: 'Recommended Monthly Close',
        tipBody:
          'On the 5th of each month, review the Overdue Rent and Property Profitability tabs and export an Excel copy for your monthly records.',
      },
    ],
    statusGlossaryTitle: 'Rent Schedule Status Quick Reference',
    statusGlossarySubtitle:
      'Every monthly rent schedule carries an explicit status badge paired with color and clear meaning:',
    statusColBadge: 'Status',
    statusColMeaning: 'Exact Accounting Meaning',
    statusColAction: 'Recommended Landlord Action',
    statuses: [
      {
        badge: 'PAID',
        meaning: 'Valid posted payment allocations equal the full amount due.',
        action: 'No action needed — open the payment receipt anytime.',
        tone: 'emerald',
      },
      {
        badge: 'PARTIALLY_PAID',
        meaning: 'Partially settled; unpaid remainder counts in Overdue Rent if past due date.',
        action: 'Follow up for the remaining balance and record the next payment.',
        tone: 'amber',
      },
      {
        badge: 'DUE',
        meaning: 'Due date is today with no payment recorded yet.',
        action: 'Send a same-day payment reminder to the tenant.',
        tone: 'amber',
      },
      {
        badge: 'OVERDUE',
        meaning: 'Due date is strictly in the past with zero valid allocations.',
        action: 'Contact the tenant immediately and monitor in Overdue Rent report.',
        tone: 'crimson',
      },
      {
        badge: 'UPCOMING',
        meaning: 'Future schedule whose due date has not arrived yet.',
        action: 'No action required — advance payments are accepted as lease credit.',
        tone: 'neutral',
      },
      {
        badge: 'VOIDED',
        meaning: 'Cancelled unallocated future schedule (e.g., after early lease termination).',
        action: 'Excluded from expected & outstanding rent while preserved for audit.',
        tone: 'neutral',
      },
    ],
    formulasTitle: 'Core Financial Formulas & Date Bases',
    formulasSubtitle:
      'Every KPI on the dashboard and reports follows a transparent, auditable definition:',
    formulaColMetric: 'Financial Metric',
    formulaColFormula: 'Formula',
    formulaColNote: 'Accounting Basis',
    formulas: [
      {
        metric: 'Expected Rent ([from, to])',
        formula: 'SUM(amountDue) of non-voided schedules with dueDate in [from, to]',
        note: 'Contractual accrual basis',
      },
      {
        metric: 'Collected Rent ([from, to])',
        formula: 'SUM(amount) of POSTED payments with paymentDate in [from, to]',
        note: 'Cash basis — excludes deposits & reversals',
      },
      {
        metric: 'Outstanding Rent (asOfDate)',
        formula: 'SUM(amountDue − validAllocatedAmount) due on or before asOfDate',
        note: 'Guaranteed >= 0.00 EGP',
      },
      {
        metric: 'Net Cash Flow ([from, to])',
        formula: 'Collected Rent ([from, to]) − Total Posted Expenses ([from, to])',
        note: 'True net cash surplus or deficit',
      },
      {
        metric: 'Collection Rate ([from, to])',
        formula: '(Valid allocations on period schedules ÷ Expected Rent) × 100',
        note: 'Safely displays 0% when Expected Rent = 0',
      },
    ],
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'Can I record a lump-sum payment covering 3 months in advance?',
        a: 'Yes. Record the full transfer as one payment using Automatic FIFO. Eirady settles any open schedules first and keeps the excess as Unallocated Credit on that lease for future months.',
      },
      {
        q: 'Why can’t I hard-delete a payment or expense I entered by mistake?',
        a: 'To protect accounting integrity, posted ledger entries are append-only. Use "Reverse Payment" or "Reverse Expense" with a reason — totals and schedule balances update immediately while preserving the audit trail.',
      },
      {
        q: 'Does a collected security deposit appear in Collected Rent?',
        a: 'No. Record deposits inside the lease’s Security Deposit Ledger so they stay strictly separated from monthly rental income and Net Cash Flow.',
      },
    ],
    footerNote:
      'Eirady (إيرادي) — Financial-First Property Management SaaS for Egypt • End-User Guide v1.0',
  },
};
