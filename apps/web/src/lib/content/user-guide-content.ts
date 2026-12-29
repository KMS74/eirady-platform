import type { SupportedLocale } from '@eirady/shared';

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
      downloadPdf: 'تحميل نسخة PDF',
      downloadPdfHref: '/docs/eirady-user-guide-ar.pdf',
      printButton: 'طباعة / حفظ PDF',
    },
    cover: {
      eyebrow: 'دليل استخدام منصة إيرادي (Eirady)',
      title: 'دليلك البسيط لإدارة عقاراتك وتحصيل الإيجارات بسهولة',
      subtitle:
        'خطوات واضحة وبسيطة تساعدك على تسجيل عماراتك وشققك، متابعة عقود الإيجار، تحصيل الدفعات وإرسال الإيصالات على واتساب، ومعرفة صافي دخلك الشهري في دقائق.',
      metaVersion: 'الإصدار 1.0 — دليل المستخدم',
      metaAudience: 'لملاك العقارات والشقق والمحلات في مصر',
      metaRegion: 'مصمم لسهولة المتابعة اليومية بالعربية والإنجليزية',
      tocTitle: 'ماذا ستجد في هذا الدليل؟',
    },
    workflowDiagramTitle: 'كيف تبدأ في 5 خطوات بسيطة؟',
    workflowDiagramSteps: [
      { step: '1', label: 'أضف عقاراتك', note: 'العمارات والشقق والمحلات' },
      { step: '2', label: 'سجّل المستأجرين', note: 'الاسم ورقم الموبايل' },
      { step: '3', label: 'أنشئ العقد', note: 'تتولد الأقساط تلقائياً' },
      { step: '4', label: 'سجّل التحصيل', note: 'وأرسل الإيصال على واتساب' },
      { step: '5', label: 'تابع أرباحك', note: 'المصروفات والتقارير الشهرية' },
    ],
    chapters: [
      {
        number: '01',
        id: 'chapter-1',
        title: 'إنشاء حسابك وتجهيز المنصة',
        summary:
          'في أقل من دقيقة يمكنك إنشاء حساب خاص بك وحدك، واختيار اللغة والمظهر المريح لعينيك.',
        steps: [
          {
            title: 'سجّل حسابك الجديد',
            detail:
              'من الصفحة الرئيسية اضغط على "ابدأ مجاناً"، ثم اكتب اسمك، بريدك الإلكتروني، رقم هاتفك، وكلمة مرور خاصة بك.',
          },
          {
            title: 'اختر اللغة والمظهر المناسبين لك',
            detail:
              'من الشريط العلوي يمكنك التبديل في أي وقت بين العربية والإنجليزية، وبين الوضع النهاري والليلي. كما يمكنك حفظ تفضيلاتك من صفحة "الإعدادات".',
          },
          {
            title: 'حسابك وبياناتك في أمان تام',
            detail:
              'جميع عقاراتك وأرقامك وحساباتك خاصة بك وحدك ولا يمكن لأي شخص آخر الاطلاع عليها، ويمكنك تغيير كلمة المرور في أي وقت.',
          },
        ],
        tipTitle: 'معلومة سريعة',
        tipBody:
          'تُحسب جميع المبالغ بالجنيه المصري تلقائياً، وتتحدث مواعيد الإيجار والمتأخرات كل يوم دون أي مجهود منك.',
      },
      {
        number: '02',
        id: 'chapter-2',
        title: 'إضافة عقاراتك ووحداتك الإيجارية',
        summary:
          'رتّب أملاكك ببساطة: أضف العقار أولاً (مثل عمارة أو فيلا)، ثم أضف تحته الشقق أو المحلات أو المكاتب.',
        steps: [
          {
            title: 'أضف عقارك الأول',
            detail:
              'افتح قسم "العقارات" واضغط "إضافة عقار". اختر نوع العقار (عمارة، فيلا، عقار تجاري...)، واكتب اسمه والمدينة والعنوان.',
          },
          {
            title: 'أضف الوحدات التابعة للعقار',
            detail:
              'افتح قسم "الوحدات" واضغط "إضافة وحدة". اختر العقار، ثم اكتب رقم الشقة أو المحل، الطابق، نوع الوحدة، والمساحة إن رغبت.',
          },
          {
            title: 'معرفة الشقق المشغولة والشاغرة تلقائياً',
            detail:
              'لن تحتاج لتحديث حالة كل شقة يدوياً: بمجرد وجود عقد سارٍ تصبح الوحدة "مشغولة" تلقائياً، وعند انتهاء العقد تعود "شاغرة". يمكنك فقط تحديد إذا كانت الوحدة تحت الصيانة.',
          },
        ],
        tipTitle: 'وفّر وقتك عند إضافة عدة شقق',
        tipBody:
          'إذا كان لديك عدة شقق متشابهة في نفس العمارة، يمكنك إضافة شقة واحدة ثم استخدام زر "تكرار" لإنشاء باقي الشقق بترقيم تلقائي في ثوانٍ.',
      },
      {
        number: '03',
        id: 'chapter-3',
        title: 'تسجيل المستأجرين وإنشاء عقود الإيجار',
        summary:
          'بمجرد تسجيل بيانات المستأجر وتفعيل العقد، يقوم إيرادي بتجهيز جدول الإيجارات الشهرية لك تلقائياً.',
        steps: [
          {
            title: 'أضف بيانات المستأجر',
            detail:
              'من قسم "المستأجرون" اضغط "إضافة مستأجر"، وسجّل اسمه ورقم هاتفه (وهو نفس الرقم الذي سترسل عليه الإيصالات عبر واتساب لاحقاً).',
          },
          {
            title: 'أنشئ عقد الإيجار',
            detail:
              'من قسم "عقود الإيجار" اضغط "إنشاء عقد إيجار". اختر العقار والوحدة والمستأجر، ثم حدد تاريخ البداية والنهاية، قيمة الإيجار الشهري، يوم الدفع، ومبلغ التأمين.',
          },
          {
            title: 'احتفظ بصورة العقد الموقع',
            detail:
              'يمكنك رفع صورة واضحة أو ملف PDF للعقد الموقع ليظل محفوظاً مع بيانات العقد وتصل إليه من هاتفك أو جهازك في أي وقت.',
          },
          {
            title: 'فعّل العقد لتجهيز الأقساط الشهرية',
            detail:
              'عند تفعيل العقد، يُنشئ النظام جميع شهور الإيجار تلقائياً، ويمنعك من إنشاء عقدين في نفس الوقت على نفس الوحدة بالخطأ.',
          },
        ],
        tipTitle: 'ماذا لو كان يوم السداد آخر الشهر؟',
        tipBody:
          'إذا اخترت يوم 30 أو 31 للسداد، يضبط النظام الشهور الأقصر تلقائياً (مثل 28 فبراير أو 30 أبريل) دون أي تدخل منك.',
      },
      {
        number: '04',
        id: 'chapter-4',
        title: 'تعديل الإيجار، متابعة التأمين، وإنهاء العقد مبكراً',
        summary:
          'كل ما قد يحدث أثناء مدة العقد — مثل الزيادة السنوية أو استلام التأمين أو إخلاء الشقة مبكراً — له زر واضح ومباشر داخل صفحة العقد.',
        steps: [
          {
            title: 'تطبيق الزيادة السنوية في الإيجار',
            detail:
              'افتح صفحة العقد واضغط "تعديل الإيجار". اختر الشهر الذي تبدأ منه القيمة الجديدة واكتب الإيجار الجديد. الشهور السابقة والمدفوعة تبقى كما هي دون تغيير.',
          },
          {
            title: 'متابعة مبلغ التأمين بشكل مستقل',
            detail:
              'من قسم "التأمين" داخل العقد، يمكنك تسجيل استلام التأمين، أو خصم أي تلفيات، أو رد التأمين للمستأجر عند الإخلاء، لترى دائماً الرصيد المتبقي بوضوح.',
          },
          {
            title: 'إنهاء العقد قبل موعده',
            detail:
              'إذا غادر المستأجر قبل نهاية المدة، اضغط "إنهاء مبكر" واختر تاريخ الإخلاء. يحتفظ النظام بسجل الشهور السابقة ويلغي الشهور المستقبلية غير المدفوعة تلقائياً.',
          },
        ],
        tipTitle: 'التأمين منفصل عن الإيجار',
        tipBody:
          'لا يدخل مبلغ التأمين ضمن أرباحك أو إيجارك الشهري، لأنه مبلغ أمانة يُرد للمستأجر عند انتهاء العقد.',
      },
      {
        number: '05',
        id: 'chapter-5',
        title: 'متابعة الإيجارات المستحقة والتنبيهات اليومية',
        summary:
          'اعرف في لمحة واحدة من دفع إيجاره، ومن اقترب موعد سداده، ومن تأخر عن الدفع.',
        steps: [
          {
            title: 'راجع قائمة المتأخرات بضغطة واحدة',
            detail:
              'من قسم "جدول الاستحقاقات" فعّل خيار "المتأخرات فقط" لترى فوراً كل الشهور المتأخرة أو المبالغ المتبقية من الدفعات الجزئية.',
          },
          {
            title: 'تعديل موعد أو قيمة شهر محدد عند الحاجة',
            detail:
              'إذا اتفقت مع المستأجر على تأجيل موعد شهر معين أو تعديل قيمته، يمكنك تعديله بسهولة مع كتابة ملاحظة قصيرة للتذكير.',
          },
          {
            title: 'تنبيهات يومية تلقائية',
            detail:
              'كل صباح يظهر لك تنبيه في أيقونة الجرس بأعلى الشاشة بالإيجارات المستحقة اليوم أو المتأخرة، حتى لا يفوتك أي موعد تحصيل.',
          },
        ],
        tipTitle: 'روتينك اليومي في 30 ثانية',
        tipBody:
          'افتح "لوحة التحكم" صباحاً، راجع قائمة المتأخرات والدفعات القادمة، واضغط "تحصيل" بجوار أي إيجار تم استلامه.',
      },
      {
        number: '06',
        id: 'chapter-6',
        title: 'تسجيل الدفعات وإرسال الإيصالات على واتساب',
        summary:
          'سجّل أي مبلغ تستلمه من المستأجر — نقداً أو إنستاباي أو تحويل بنكي — وأرسل له إيصالاً مرتباً في ثوانٍ.',
        steps: [
          {
            title: 'سجّل الدفعة المستلمة',
            detail:
              'من قسم "المدفوعات" اضغط "تسجيل دفعة". اختر العقد، اكتب المبلغ، التاريخ، وطريقة الدفع (نقدي، إنستاباي، تحويل بنكي...). يمكنك أيضاً إرفاق صورة التحويل.',
          },
          {
            title: 'توزيع المبلغ تلقائياً على الشهور',
            detail:
              'افتراضياً يوزّع النظام المبلغ تلقائياً على أقدم شهر غير مدفوع أولاً. وإذا رغبت، يمكنك اختيار الشهور التي تريد سدادها يدوياً.',
          },
          {
            title: 'الاحتفاظ بالمبالغ المقدمة كرصيد للمستأجر',
            detail:
              'إذا دفع المستأجر مبلغاً أكبر من المطلوب حالياً، يُحفظ الفائض كـ "رصيد مقدم" على نفس العقد لتستخدمه في سداد الشهور القادمة بضغطة واحدة.',
          },
          {
            title: 'طباعة الإيصال أو إرساله عبر واتساب',
            detail:
              'اضغط "الإيصال" بجوار أي دفعة لعرض سند استلام رسمي ومنسّق. يمكنك حفظه كملف PDF أو إرسال ملخصه مباشرة للمستأجر على واتساب.',
          },
        ],
        tipTitle: 'لا تقلق من تسجيل الدفعة مرتين',
        tipBody:
          'حتى لو كان الإنترنت ضعيفاً وضغطت على زر الحفظ أكثر من مرة، يحمي النظام حساباتك من تكرار نفس الدفعة بالخطأ.',
      },
      {
        number: '07',
        id: 'chapter-7',
        title: 'تسجيل المصروفات وتصحيح أي خطأ بسهولة',
        summary:
          'سجّل مصروفات الصيانة والخدمات لتعرف صافي ربحك الحقيقي، وصحّح أي إدخال خاطئ دون فقدان سجل حساباتك.',
        steps: [
          {
            title: 'سجّل مصروفاً على العقار أو على شقة محددة',
            detail:
              'من قسم "المصروفات" اضغط "تسجيل مصروف". اختر العقار، واترك خانة الوحدة فارغة إذا كان المصروف للعمارة كلها (مثل المصعد أو النظافة)، أو اختر الشقة المحددة.',
          },
          {
            title: 'أضف التصنيف وصورة الفاتورة',
            detail:
              'اختر نوع المصروف (صيانة، إصلاحات، مرافق، أمن ونظافة...) واكتب اسم الفني أو المورد، وارفق صورة الفاتورة للرجوع إليها لاحقاً.',
          },
          {
            title: 'تصحيح خطأ في دفعة أو مصروف',
            detail:
              'لو غلطت في مبلغ دفعة أو مصروف، اضغط «إلغاء الدفعة» أو «إلغاء المصروف» واكتب سبب بسيط. الأرقام بتتصلّح فوراً مع بقاء ملاحظة واضحة باللي حصل.',
          },
        ],
        tipTitle: 'ليه بنستخدم «إلغاء الدفعة» بدل الحذف النهائي؟',
        tipBody:
          'الاحتفاظ بسجل واضح للتعديلات بيحمي حقك وحق المستأجر وبيخلي مراجعة حساباتك مع شريك أو محاسب سهلة وواضحة.',
      },
      {
        number: '08',
        id: 'chapter-8',
        title: 'ملخص الحسابات والتقارير وتصدير ملفات Excel',
        summary:
          'شوف ملخص دخلك ومصاريفك برسوم بيانية واضحة، وحمّل تقارير جاهزة للطباعة أو المشاركة.',
        steps: [
          {
            title: 'متابعة أرقامك من ملخص الحسابات',
            detail:
              'اختار الفترة اللي عايزها (الشهر الحالي، الشهر الماضي، من بداية السنة، أو فترة مخصصة) واختار عقار محدد أو كل عقاراتك لمتابعة الإيجار المحصّل والمتأخرات وصافي الربح.',
          },
          {
            title: 'استعراض التقارير الجاهزة',
            detail:
              'في صفحة «التقارير» هتلاقي 6 تقارير واضحة: الإيجار المحصّل، المبالغ المتبقية، الإيجارات المتأخرة، المصاريف، أرباح كل عقار، وصافي الربح الشهري.',
          },
          {
            title: 'تحميل التقارير بصيغة Excel',
            detail:
              'اضغط "تصدير Excel" لتحميل جدول منسّق وجاهز للطباعة أو الإرسال للمحاسب أو الشركاء بضغطة واحدة.',
          },
        ],
        tipTitle: 'عادة شهرية مريحة',
        tipBody:
          'في اليوم الخامس من كل شهر، ألقِ نظرة سريعة على تقرير "الإيجار المتأخر" وتقرير "ربحية العقار" واحفظ نسخة Excel لأرشيفك.',
      },
    ],
    statusGlossaryTitle: 'ماذا تعني ألوان وحالات الإيجار الشهري؟',
    statusGlossarySubtitle:
      'يستخدم إيرادي ألواناً وكلمات واضحة لتعرف حالة كل شهر في ثانية:',
    statusColBadge: 'الحالة',
    statusColMeaning: 'ماذا تعني؟',
    statusColAction: 'ما الذي تفعله؟',
    statuses: [
      {
        badge: 'مسدد بالكامل',
        meaning: 'تم دفع كامل قيمة إيجار هذا الشهر.',
        action: 'لا يوجد إجراء — يمكنك عرض أو مشاركة الإيصال في أي وقت.',
        tone: 'emerald',
      },
      {
        badge: 'مسدد جزئياً',
        meaning: 'دفع المستأجر جزءاً من الإيجار وما زال عليه مبلغ متبقٍ.',
        action: 'تابع المستأجر لسداد الباقي وسجّل الدفعة عند استلامها.',
        tone: 'amber',
      },
      {
        badge: 'مستحق اليوم',
        meaning: 'اليوم هو موعد سداد إيجار هذا الشهر ولم يُسجّل دفع بعد.',
        action: 'أرسل تذكيراً لطيفاً للمستأجر بموعد السداد.',
        tone: 'amber',
      },
      {
        badge: 'متأخر',
        meaning: 'مرّ موعد السداد ولم يتم دفع الإيجار بعد.',
        action: 'تواصل مع المستأجر وتابع المبلغ من قائمة المتأخرات.',
        tone: 'crimson',
      },
      {
        badge: 'قادم',
        meaning: 'شهر مستقبلي لم يحن موعد سداده بعد.',
        action: 'لا يوجد إجراء الآن — ويمكن قبول سداد مقدم عليه في أي وقت.',
        tone: 'neutral',
      },
      {
        badge: 'ملغى',
        meaning: 'شهر مستقبلي تم إلغاؤه (مثلاً عند إنهاء العقد مبكراً).',
        action: 'لا يُحسب ضمن المبالغ المطلوبة من المستأجر.',
        tone: 'neutral',
      },
    ],
    formulasTitle: 'كيف تُحسب أرقامك في لوحة التحكم؟',
    formulasSubtitle:
      'شرح بسيط وواضح لكل رقم تراه في لوحة التحكم والتقارير:',
    formulaColMetric: 'الرقم المعروض',
    formulaColFormula: 'كيف يُحسب ببساطة؟',
    formulaColNote: 'ملاحظة مهمة',
    formulas: [
      {
        metric: 'الإيجار المطلوب',
        formula: 'مجموع إيجارات الشهور اللي ميعادها في الفترة اللي اخترتها.',
        note: 'ما بيشملش الشهور الملغية.',
      },
      {
        metric: 'الإيجار المحصّل',
        formula: 'إجمالي فلوس الإيجار اللي استلمتها فعلاً خلال الفترة.',
        note: 'ما بيشملش مبلغ التأمين أو الدفعات الملغية.',
      },
      {
        metric: 'المتبقي من الإيجار',
        formula: 'إجمالي الإيجارات اللي ميعادها جه لحد النهارده ولسه ماتدفعتش.',
        note: 'بيتحدّث تلقائياً أول ما تسجّل أي دفعة.',
      },
      {
        metric: 'صافي الربح',
        formula: 'الإيجار المحصّل ناقص المصاريف اللي دفعتها في نفس الفترة.',
        note: 'يوريك صافي الربح الفعلي في جيبك.',
      },
      {
        metric: 'نسبة السداد',
        formula: 'النسبة المئوية للي اتسدد مقارنة بالإيجار المطلوب.',
        note: 'بتساعدك تعرف انتظام السداد بسرعة.',
      },
    ],
    faqTitle: 'أسئلة شائعة للملاك',
    faqs: [
      {
        q: 'هل يمكنني تسجيل دفعة لعدة أشهر مقدماً مرة واحدة؟',
        a: 'نعم بكل سهولة. سجّل المبلغ الإجمالي كدفعة واحدة، وسيقوم إيرادي بتسديد الشهور المستحقة أولاً وحفظ الباقي كرصيد مقدم للمستأجر يُخصم من الشهور القادمة.',
      },
      {
        q: 'ماذا لو دفع المستأجر نصف الإيجار فقط هذا الشهر؟',
        a: 'سجّل المبلغ الذي استلمته فقط. ستتحول حالة الشهر تلقائياً إلى "مسدد جزئياً" ويظل المبلغ المتبقي ظاهراً حتى يسدده المستأجر لاحقاً.',
      },
      {
        q: 'هل يظهر مبلغ التأمين ضمن أرباح الإيجار؟',
        a: 'لا. عند تسجيل التأمين من قسم التأمين داخل صفحة العقد، يظل محفوظاً في رصيد منفصل ولا يختلط أبداً بإيرادات الإيجار الشهري.',
      },
      {
        q: 'سجّلت دفعة بمبلغ غلط، إزاي أصلّحها؟',
        a: 'اضغط على زر «إلغاء الدفعة» جنب الدفعة واكتب سبب بسيط (مثل: خطأ في المبلغ)، وبعدها سجّل الدفعة الصح. كل الأرقام بتتحدّث فوراً.',
      },
      {
        q: 'هل يمكنني استخدام إيرادي من الموبايل؟',
        a: 'نعم، تعمل المنصة بسلاسة على الموبايل والكمبيوتر، ويمكنك تسجيل الدفعات وإرسال إيصالات واتساب مباشرة من هاتفك.',
      },
    ],
    footerNote:
      'إيرادي (Eirady) — إدارة عقاراتك وإيجاراتك ببساطة ووضوح • دليل المستخدم',
  },
  en: {
    toolbar: {
      backHome: 'Back to Home',
      openApp: 'Open Dashboard',
      switchLangLabel: 'النسخة العربية',
      switchLangHref: '/guide?lang=ar',
      downloadPdf: 'Download PDF',
      downloadPdfHref: '/docs/eirady-user-guide-en.pdf',
      printButton: 'Print / Save PDF',
    },
    cover: {
      eyebrow: 'Eirady (إيرادي) User Guide',
      title: 'A Simple Guide to Managing Your Properties & Collecting Rent',
      subtitle:
        'Clear, everyday steps to add your buildings and units, create leases, record rent payments, send WhatsApp receipts, track expenses, and see your real monthly profit.',
      metaVersion: 'Version 1.0 — End-User Guide',
      metaAudience: 'Made for landlords & property owners in Egypt',
      metaRegion: 'Simple daily management in Arabic & English',
      tocTitle: 'What’s inside this guide',
    },
    workflowDiagramTitle: 'Get started in 5 simple steps',
    workflowDiagramSteps: [
      { step: '1', label: 'Add Properties', note: 'Buildings, villas & units' },
      { step: '2', label: 'Add Tenants', note: 'Name & phone number' },
      { step: '3', label: 'Create a Lease', note: 'Monthly rent auto-created' },
      { step: '4', label: 'Collect Rent', note: 'Send WhatsApp receipts' },
      { step: '5', label: 'Track Profit', note: 'Expenses & Excel reports' },
    ],
    chapters: [
      {
        number: '01',
        id: 'chapter-1',
        title: 'Create Your Account & Pick Your Preferences',
        summary:
          'Set up your private landlord workspace in under a minute and choose the language and theme that feel best.',
        steps: [
          {
            title: 'Sign up or sign in',
            detail:
              'Click "Start free" on the homepage, then enter your name, email address, phone number, and a password.',
          },
          {
            title: 'Switch language and Light / Dark mode anytime',
            detail:
              'Use the buttons in the top bar to switch between Arabic and English, or between Light and Dark mode. You can also save your defaults in Settings.',
          },
          {
            title: 'Private and secure by default',
            detail:
              'Only you can see your properties, tenants, and financial figures. You can update your password anytime from Settings.',
          },
        ],
        tipTitle: 'Good to know',
        tipBody:
          'All amounts are tracked accurately in Egyptian Pounds (EGP), and due dates and late rent alerts update automatically every day.',
      },
      {
        number: '02',
        id: 'chapter-2',
        title: 'Add Your Properties & Rental Units',
        summary:
          'Keep your portfolio neat: add each property first (like a building or villa), then add the apartments, shops, or offices inside it.',
        steps: [
          {
            title: 'Add a property',
            detail:
              'Go to Properties and click "Add Property". Pick the property type (Residential Building, Villa, Commercial, etc.), then enter its name, city, and address.',
          },
          {
            title: 'Add units under that property',
            detail:
              'Go to Units and click "Add Unit". Choose the property, enter the unit number (like Apt 302 or Shop 1), pick the floor and unit type, and add the area if you know it.',
          },
          {
            title: 'Occupied & Vacant status updates automatically',
            detail:
              'You never have to manually mark a unit as occupied or vacant. Whenever a unit has an active lease, Eirady marks it Occupied automatically — and Vacant once the lease ends.',
          },
        ],
        tipTitle: 'Save time with multiple similar units',
        tipBody:
          'Have 10 similar apartments in one building? Add the first unit, then click "Duplicate" to create the rest with automatic unit numbering in seconds.',
      },
      {
        number: '03',
        id: 'chapter-3',
        title: 'Add Tenants & Create Leases',
        summary:
          'Once you save a tenant and activate their lease, Eirady automatically prepares every monthly rent due date for you.',
        steps: [
          {
            title: 'Save a tenant’s contact info',
            detail:
              'Go to Tenants and click "Add Tenant". Enter their full name and phone number (used to share receipts directly on WhatsApp), plus an optional email or notes.',
          },
          {
            title: 'Create a lease',
            detail:
              'Go to Leases and click "Create Lease". Pick the Property, Unit, and Tenant, choose the start and end dates, enter the monthly rent, due day (1–31), and security deposit.',
          },
          {
            title: 'Attach a photo or PDF of the signed contract',
            detail:
              'Upload a clear photo or PDF copy of the signed contract so you always have it handy on your phone or computer.',
          },
          {
            title: 'Activate the lease to generate monthly rent',
            detail:
              'Activating the lease immediately creates the monthly rent schedule. Eirady also prevents accidentally creating two overlapping leases for the same unit.',
          },
        ],
        tipTitle: 'What if rent is due at the end of the month?',
        tipBody:
          'If you pick day 30 or 31, Eirady automatically adjusts shorter months (like February 28/29 or April 30) so no month is ever missed.',
      },
      {
        number: '04',
        id: 'chapter-4',
        title: 'Rent Increases, Security Deposits & Early Move-Outs',
        summary:
          'Handle everyday mid-lease changes right from the Lease page without messing up past months.',
        steps: [
          {
            title: 'Apply an annual rent increase',
            detail:
              'Open the lease and click "Amend Rent". Pick the starting month for the new rent and enter the new amount. Past and already-paid months stay untouched.',
          },
          {
            title: 'Keep security deposits separate',
            detail:
              'Inside the lease’s Security Deposit section, record when you collect the deposit, deduct any repair costs, or refund it at move-out — so you always know the exact balance held.',
          },
          {
            title: 'End a lease early',
            detail:
              'If a tenant moves out ahead of schedule, click "Terminate Early" and pick the move-out date. Past months are kept for your records and future unpaid months are automatically cancelled.',
          },
        ],
        tipTitle: 'Deposits stay separate from rent income',
        tipBody:
          'Security deposits never count as rental profit because they are held on behalf of the tenant until move-out.',
      },
      {
        number: '05',
        id: 'chapter-5',
        title: 'Check Monthly Rent & Daily Reminders',
        summary:
          'See at a glance who has paid, who is due soon, and who is overdue.',
        steps: [
          {
            title: 'Filter late rent in one click',
            detail:
              'Open Rent Schedules and turn on "Overdue only" to see every late month, including any unpaid remainder from partial payments.',
          },
          {
            title: 'Adjust a single month when needed',
            detail:
              'Need to shift a due date or adjust one month’s rent? Use the row menu on that month and add a quick note explaining why.',
          },
          {
            title: 'Automatic daily alerts',
            detail:
              'Each morning, Eirady checks for rent that is coming up, due today, or overdue and notifies you in the bell icon at the top of the screen.',
          },
        ],
        tipTitle: 'Your 30-second morning check',
        tipBody:
          'Open the Dashboard each morning to glance at Overdue and Upcoming rent, then click "Collect" right next to any payment you receive.',
      },
      {
        number: '06',
        id: 'chapter-6',
        title: 'Record Payments & Send WhatsApp Receipts',
        summary:
          'Log every payment you receive — Cash, InstaPay, or Bank Transfer — and share a clean receipt in seconds.',
        steps: [
          {
            title: 'Record a rent payment',
            detail:
              'Go to Payments and click "Record Payment". Pick the lease, enter the amount received, date, and payment method (Cash, InstaPay, Bank Transfer, etc.). You can also attach a transfer screenshot.',
          },
          {
            title: 'Apply rent automatically (oldest month first)',
            detail:
              'By default, Eirady applies the payment to the oldest unpaid month first. If you prefer, you can choose specific months manually.',
          },
          {
            title: 'Save extra payments as advance credit',
            detail:
              'If a tenant pays more than what is currently due, Eirady saves the extra amount as Advance Credit on their lease so you can apply it to future months with one click.',
          },
          {
            title: 'Print a PDF receipt or send on WhatsApp',
            detail:
              'Click "Receipt" next to any payment to view a clean, official voucher. You can print or save it as PDF, or tap "Send via WhatsApp" to share it with your tenant right away.',
          },
        ],
        tipTitle: 'Protected against accidental double-entry',
        tipBody:
          'Even on a slow mobile connection, Eirady makes sure tapping Save twice won’t record the same payment twice.',
      },
      {
        number: '07',
        id: 'chapter-7',
        title: 'Track Expenses & Fix Mistakes Easily',
        summary:
          'Record maintenance and running costs to see your real profit, and correct any entry without losing track of your history.',
        steps: [
          {
            title: 'Record a property or unit expense',
            detail:
              'Go to Expenses and click "Record Expense". Pick the property — leave Unit blank for whole-building costs (like elevator servicing or cleaning), or pick a specific unit.',
          },
          {
            title: 'Pick a category and attach the receipt',
            detail:
              'Choose a category (Maintenance, Repairs, Utilities, Cleaning & Security, etc.), add the technician or vendor name, and upload a photo of the bill.',
          },
          {
            title: 'Fix an entry with one click',
            detail:
              'Entered the wrong amount for a payment or expense? Click "Reverse Payment" or "Reverse Expense" and add a short note. Your totals update immediately and your history stays crystal clear.',
          },
        ],
        tipTitle: 'Why reverse instead of delete?',
        tipBody:
          'Keeping a clear record of corrections prevents confusion later — especially when reviewing numbers with partners or an accountant.',
      },
      {
        number: '08',
        id: 'chapter-8',
        title: 'Dashboard, Reports & Excel Export',
        summary:
          'See how your properties are performing with clear charts and download ready-to-share Excel reports.',
        steps: [
          {
            title: 'Check your Financial Dashboard',
            detail:
              'Filter by This Month, Last Month, This Quarter, Year to Date, or any custom dates — and view all properties together or focus on one building.',
          },
          {
            title: 'Explore all 6 ready-made reports',
            detail:
              'Open Financial Reports to switch between Rent Collection, Outstanding Balances, Overdue Rent, Expenses, Property Profitability, and Monthly Cash Flow.',
          },
          {
            title: 'Download as Excel or CSV',
            detail:
              'Click "Export Excel" for a neatly formatted spreadsheet ready to print or share with your accountant or co-owners.',
          },
        ],
        tipTitle: 'A simple monthly habit',
        tipBody:
          'On the 5th of each month, open Overdue Rent and Property Profitability and save an Excel copy for your monthly records.',
      },
    ],
    statusGlossaryTitle: 'What Each Rent Status Means',
    statusGlossarySubtitle:
      'Color-coded badges make it easy to see where every monthly rent stands:',
    statusColBadge: 'Status',
    statusColMeaning: 'What it means',
    statusColAction: 'What to do',
    statuses: [
      {
        badge: 'Paid',
        meaning: 'The full rent for this month has been paid.',
        action: 'All set — view or share the receipt anytime.',
        tone: 'emerald',
      },
      {
        badge: 'Partially Paid',
        meaning: 'Part of the rent was paid, and a remaining balance is still open.',
        action: 'Follow up with the tenant for the remaining amount.',
        tone: 'amber',
      },
      {
        badge: 'Due Today',
        meaning: 'This month’s rent is due today and hasn’t been recorded yet.',
        action: 'Send a friendly payment reminder to the tenant.',
        tone: 'amber',
      },
      {
        badge: 'Overdue',
        meaning: 'The due date has passed and this rent is still unpaid.',
        action: 'Contact the tenant and track it in your Overdue Rent list.',
        tone: 'crimson',
      },
      {
        badge: 'Upcoming',
        meaning: 'A future month whose due date hasn’t arrived yet.',
        action: 'No action needed — advance payments are always welcome.',
        tone: 'neutral',
      },
      {
        badge: 'Cancelled',
        meaning: 'A future month that was cancelled (for example, after an early move-out).',
        action: 'Automatically excluded from what the tenant owes.',
        tone: 'neutral',
      },
    ],
    formulasTitle: 'How Your Numbers Are Calculated',
    formulasSubtitle:
      'A plain-language explanation of the key numbers on your dashboard and reports:',
    formulaColMetric: 'Number',
    formulaColFormula: 'How it’s calculated',
    formulaColNote: 'Helpful note',
    formulas: [
      {
        metric: 'Expected Rent',
        formula: 'Total rent scheduled to be due during the period you picked.',
        note: 'Excludes cancelled months.',
      },
      {
        metric: 'Collected Rent',
        formula: 'Actual rent money you received during that period.',
        note: 'Excludes security deposits and reversed payments.',
      },
      {
        metric: 'Still Owed (Outstanding)',
        formula: 'Total rent due up to today that hasn’t been paid yet.',
        note: 'Updates automatically as soon as you record a payment.',
      },
      {
        metric: 'Net Cash Flow',
        formula: 'Collected Rent minus Expenses paid during the same period.',
        note: 'Shows your real net profit for the period.',
      },
      {
        metric: 'Collection Rate',
        formula: 'Percentage of expected rent you have already collected.',
        note: 'A quick pulse check on on-time payments.',
      },
    ],
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'Can I record one payment that covers 3 months in advance?',
        a: 'Yes. Record the full amount as a single payment. Eirady automatically pays off any open months first and saves the rest as Advance Credit on the lease for upcoming months.',
      },
      {
        q: 'What if a tenant only pays half the rent this month?',
        a: 'Record the amount you received. That month automatically updates to "Partially Paid" and clearly shows the remaining balance until they pay the rest.',
      },
      {
        q: 'Does a security deposit show up as rent income?',
        a: 'No. When you record a deposit in the lease’s Security Deposit section, it stays completely separate from your monthly rent and net profit.',
      },
      {
        q: 'I entered the wrong amount for a payment — how do I fix it?',
        a: 'Click "Reverse Payment" on that entry, add a short note (like "Wrong amount"), and then record the right payment. All totals update right away.',
      },
      {
        q: 'Can I use Eirady from my phone?',
        a: 'Yes! Eirady works smoothly on both mobile and desktop, so you can record payments and send WhatsApp receipts from anywhere.',
      },
    ],
    footerNote:
      'Eirady (إيرادي) — Simple, Clear Property Management for Landlords in Egypt • User Guide',
  },
};
