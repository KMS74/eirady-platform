import type { SupportedLocale } from '@eirady/shared';

export interface LedgerDemoStep {
  id: 'lease' | 'payment' | 'cashflow';
  stepNumber: string;
  tabLabel: string;
  headline: string;
  propertyLabel: string;
  unitCode: string;
  rows: readonly {
    label: string;
    amount: string;
    tone: 'emerald' | 'amber' | 'crimson' | 'neutral';
    statusLabel: string;
  }[];
}

export interface LifecycleStage {
  step: string;
  id: 'portfolio' | 'lease' | 'payments' | 'reports';
  title: string;
  description: string;
}

export interface CapabilityItem {
  id: 'portfolio' | 'schedules' | 'payments' | 'expenses';
  title: string;
  description: string;
}

export interface RoadmapPreviewItem {
  id: 'reminders' | 'contracts' | 'portal' | 'maintenance' | 'utilities';
  tierBadge: string;
  title: string;
  description: string;
}

export interface LandlordSegmentItem {
  unitsRange: string;
  title: string;
  quote: string;
  recommendedTier: string;
}

export interface MarketingCopy {
  nav: {
    howItWorks: string;
    features: string;
    pricing: string;
    about: string;
    faq: string;
    contact: string;
    userGuide: string;
    skipToContent: string;
    signIn: string;
    createAccount: string;
    openDashboard: string;
    menuLabel: string;
  };
  hero: {
    badge: string;
    headline: string;
    subheadline: string;
    primaryCtaGuest: string;
    primaryCtaAuth: string;
    secondaryCtaPdf: string;
    demoTitle: string;
    demoNextStepLabel: string;
    demoRestartLabel: string;
    demoSteps: readonly LedgerDemoStep[];
  };
  lifecycle: {
    title: string;
    subtitle: string;
    visualAlt: string;
    stages: readonly LifecycleStage[];
  };
  engine: {
    title: string;
    subtitle: string;
    tabs: {
      split: {
        label: string;
        title: string;
        description: string;
        incomingLabel: string;
        incomingAmount: string;
        allocations: readonly {
          period: string;
          amount: string;
          badge: string;
          tone: 'crimson' | 'emerald' | 'amber';
        }[];
      };
      deposits: {
        label: string;
        title: string;
        description: string;
        rentalLedgerTitle: string;
        rentalLedgerItems: readonly { label: string; amount: string }[];
        depositVaultTitle: string;
        depositVaultItems: readonly { label: string; amount: string }[];
      };
      corrections: {
        label: string;
        title: string;
        description: string;
        steps: readonly {
          step: string;
          title: string;
          detail: string;
          tone: 'emerald' | 'amber' | 'crimson';
        }[];
      };
    };
  };
  features: {
    title: string;
    subtitle: string;
    items: readonly CapabilityItem[];
    reportsHeading: string;
    reportsList: readonly string[];
    exportNote: string;
  };
  guideSection: {
    title: string;
    subtitle: string;
    coverTitle: string;
    highlights: readonly string[];
    downloadPrimaryPdf: string;
    downloadAltPdf: string;
    openInteractiveGuide: string;
    primaryPdfHref: string;
    altPdfHref: string;
  };
  roadmapSection: {
    title: string;
    subtitle: string;
    statusLabel: string;
    items: readonly RoadmapPreviewItem[];
    segmentsTitle: string;
    segments: readonly LandlordSegmentItem[];
  };
  pricingPreview: {
    viewFullComparison: string;
  };
  finalCta: {
    title: string;
    subtitle: string;
    primaryGuest: string;
    primaryAuth: string;
    secondaryContact: string;
    secondaryPdf: string;
  };
  footer: {
    description: string;
    egyptBadge: string;
    columns: {
      product: string;
      company: string;
      resources: string;
      legal: string;
    };
    howItWorksLabel: string;
    engineLabel: string;
    pricingLabel: string;
    mobileAppLabel: string;
    aboutLabel: string;
    faqLabel: string;
    contactLabel: string;
    arabicPdfLabel: string;
    englishPdfLabel: string;
    webGuideLabel: string;
    termsLabel: string;
    privacyLabel: string;
    refundLabel: string;
    copyright: string;
  };
}

export const MARKETING_CONTENT: Record<SupportedLocale, MarketingCopy> = {
  ar: {
    nav: {
      howItWorks: 'كيف يعمل',
      features: 'المميزات',
      pricing: 'الأسعار',
      about: 'عن إيرادي',
      faq: 'الأسئلة الشائعة',
      contact: 'تواصل معنا',
      userGuide: 'دليل المستخدم',
      skipToContent: 'تخطَّ إلى المحتوى الرئيسي',
      signIn: 'تسجيل الدخول',
      createAccount: 'جرّب مجاناً',
      openDashboard: 'لوحة التحكم',
      menuLabel: 'القائمة',
    },
    hero: {
      badge: 'نظام بسيط لملاك العقارات في مصر — تجربة Pro مجانية 14 يوماً',
      headline: 'تابع إيجارات شققك، المتأخرات، وصافي أرباحك في مكان واحد.',
      subheadline:
        'بدل جداول Excel ورسايل واتساب المتفرقة، إيرادي بيجهّز مواعيد الإيجار الشهرية تلقائياً، ويفصل مبلغ التأمين عن الإيجار، ويطلّع إيصالات دفع وتقارير جاهزة بضغطة واحدة.',
      primaryCtaGuest: 'ابدأ تجربة 14 يوماً مجاناً',
      primaryCtaAuth: 'افتح لوحة التحكم',
      secondaryCtaPdf: 'استعرض الباقات والأسعار',
      demoTitle: 'جرّب خطوات العمل في إيرادي',
      demoNextStepLabel: 'الخطوة التالية',
      demoRestartLabel: 'إعادة العرض',
      demoSteps: [
        {
          id: 'lease',
          stepNumber: '1',
          tabLabel: 'تفعيل العقد',
          headline: 'الوحدة تصبح مشغولة وتُجهّز الأقساط الشهرية تلقائياً',
          propertyLabel: 'عمارة المعادي',
          unitCode: 'شقة 302',
          rows: [
            {
              label: 'الإيجار الشهري',
              amount: '12,000 ج.م',
              tone: 'neutral',
              statusLabel: 'عقد نشط',
            },
            {
              label: 'التأمين (محفوظ منفصلاً)',
              amount: '24,000 ج.م',
              tone: 'amber',
              statusLabel: 'أمانة',
            },
            {
              label: 'متبقي من شهر مارس',
              amount: '4,000 ج.م',
              tone: 'crimson',
              statusLabel: 'متأخر',
            },
          ],
        },
        {
          id: 'payment',
          stepNumber: '2',
          tabLabel: 'استلام الدفعة',
          headline: 'تحويل 20,000 ج.م يسدّد الأقدم أولاً ويحفظ الباقي كرصيد',
          propertyLabel: 'إنستاباي',
          unitCode: 'شقة 302',
          rows: [
            {
              label: 'سداد متبقي مارس',
              amount: '4,000 ج.م',
              tone: 'emerald',
              statusLabel: 'تم السداد',
            },
            {
              label: 'سداد قسط أبريل',
              amount: '12,000 ج.م',
              tone: 'emerald',
              statusLabel: 'تم السداد',
            },
            {
              label: 'رصيد للشهر القادم',
              amount: '4,000 ج.م',
              tone: 'amber',
              statusLabel: 'رصيد مقدم',
            },
          ],
        },
        {
          id: 'cashflow',
          stepNumber: '3',
          tabLabel: 'صافي الربح',
          headline: 'خصم المصروفات لمعرفة الربح الحقيقي وإرسال الإيصال',
          propertyLabel: 'ملخص أبريل',
          unitCode: 'شقة 302',
          rows: [
            {
              label: 'الإيجار المحصل',
              amount: '20,000 ج.م',
              tone: 'emerald',
              statusLabel: 'دخل',
            },
            {
              label: 'مصروف صيانة سباكة',
              amount: '- 1,450 ج.م',
              tone: 'crimson',
              statusLabel: 'مصروف',
            },
            {
              label: 'صافي الربح الفعلي',
              amount: '18,550 ج.م',
              tone: 'emerald',
              statusLabel: 'صافي',
            },
          ],
        },
      ],
    },
    lifecycle: {
      title: 'كيف يعمل إيرادي في 4 خطوات بسيطة؟',
      subtitle: 'من إضافة أول شقة حتى استخراج صافي الربح والإيصالات — كل خطوة واضحة ومرتبطة بالتي تليها.',
      visualAlt: 'مخطط يوضح كيف يربط إيرادي العقارات بالعقود وتحصيل الإيجار والتقارير',
      stages: [
        {
          step: '1',
          id: 'portfolio',
          title: 'أضف عقاراتك ووحداتك',
          description: 'سجّل العمارات أو الشقق أو المحلات، وتابع الشاغر والمشغول تلقائياً.',
        },
        {
          step: '2',
          id: 'lease',
          title: 'سجّل المستأجر والعقد',
          description: 'حدد الإيجار الشهري وموعد الاستحقاق وأرفق صورة العقد — وتُنشأ الأقساط تلقائياً.',
        },
        {
          step: '3',
          id: 'payments',
          title: 'سجّل التحصيل وأصدر الإيصال',
          description: 'سجّل النقدي أو إنستاباي أو التحويل البنكي وأرسل الإيصال للمستأجر على واتساب أو PDF.',
        },
        {
          step: '4',
          id: 'reports',
          title: 'تابع المصروفات وصافي الربح',
          description: 'أضف مصروفات الصيانة والمرافق وصدّر تقاريرك الشهرية إلى Excel في ثوانٍ.',
        },
      ],
    },
    engine: {
      title: 'كيف يحافظ إيرادي على دقة حساباتك؟',
      subtitle: 'ثلاث قواعد بسيطة تحميك من أخطاء الجداول اليدوية وتبقي أرقامك واضحة دائماً.',
      tabs: {
        split: {
          label: 'توزيع الدفعات تلقائياً',
          title: 'دفعة واحدة تغطي المتأخرات والشهر الحالي وتحفظ الفائض',
          description:
            'عندما يدفع المستأجر مبلغاً أكبر من قسط شهر واحد، يغلق إيرادي الأقساط الأقدم أولاً ويحفظ الباقي كرصيد مقدم للشهر القادم.',
          incomingLabel: 'مبلغ مستلم من المستأجر',
          incomingAmount: '20,000 ج.م',
          allocations: [
            { period: 'متبقي قسط مارس (متأخر)', amount: '4,000 ج.م', badge: 'تم الإغلاق', tone: 'crimson' },
            { period: 'قسط أبريل الحالي', amount: '12,000 ج.م', badge: 'مسدد بالكامل', tone: 'emerald' },
            { period: 'فائض محفوظ لقسط مايو', amount: '4,000 ج.م', badge: 'رصيد مقدم', tone: 'amber' },
          ],
        },
        deposits: {
          label: 'عزل مبلغ التأمين',
          title: 'التأمين أمانة مستقلة لا تختلط أبداً بإيرادات الإيجار',
          description:
            'يتابع إيرادي مبالغ التأمين (التحصيل، الخصم عند الإخلاء، والاسترداد) في قسم مستقل حتى لا تظهر أرباحك الشهرية أكبر من الحقيقة.',
          rentalLedgerTitle: 'إيرادات الإيجار الشهرية',
          rentalLedgerItems: [
            { label: 'الإيجار المحصل', amount: '44,000 ج.م' },
            { label: 'المصروفات', amount: '- 5,200 ج.م' },
            { label: 'صافي الربح', amount: '38,800 ج.م' },
          ],
          depositVaultTitle: 'حساب التأمينات (منفصل تماماً)',
          depositVaultItems: [
            { label: 'تأمينات مستلمة', amount: '96,000 ج.م' },
            { label: 'خصومات واستردادات', amount: '- 16,000 ج.م' },
            { label: 'التأمين المحفوظ حالياً', amount: '80,000 ج.م' },
          ],
        },
        corrections: {
          label: 'تصحيح الأخطاء بأمان',
          title: 'لا حذف عشوائي — أي خطأ يُعكس بوضوح مع حفظ السجل',
          description:
            'إذا سجلت دفعة أو مصروفاً بالخطأ، يمكنك عكسه بذكر السبب، فتعود الأرصدة الصحيحة فوراً ويبقى سجل الحسابات واضحاً لك وللمستأجر.',
          steps: [
            {
              step: '1',
              title: 'قيد مسجل بالخطأ',
              detail: 'مثلاً تم تسجيل نفس التحويل مرتين.',
              tone: 'emerald',
            },
            {
              step: '2',
              title: 'عكس القيد مع ذكر السبب',
              detail: 'تضغط "عكس" وتكتب السبب باختصار.',
              tone: 'amber',
            },
            {
              step: '3',
              title: 'الأرصدة تتصحح تلقائياً',
              detail: 'يُستبعد المبلغ فوراً من الأرباح مع بقاء سجل واضح.',
              tone: 'crimson',
            },
          ],
        },
      },
    },
    features: {
      title: 'كل ما تحتاجه لإدارة عقاراتك بسهولة',
      subtitle: 'واجهة عربية بسيطة مع إمكانية التبديل للإنجليزية والوضع الليلي في أي وقت.',
      items: [
        {
          id: 'portfolio',
          title: 'العقارات والعقود والزيادات',
          description:
            'أرفق صورة العقد الموقع، طبّق الزيادة السنوية على الشهور القادمة فقط، وامنَع تسجيل عقدين متداخلين على نفس الوحدة.',
        },
        {
          id: 'schedules',
          title: 'تنبيهات الاستحقاق والمتأخرات',
          description:
            'اعرف كل صباح من دفع، ومن تأخر، وما هي الأقساط القادمة خلال 30 يوماً دون مراجعة دفاتر أو رسائل قديمة.',
        },
        {
          id: 'payments',
          title: 'إيصالات PDF ومشاركة واتساب',
          description:
            'سجّل الدفعات النقدية أو إنستاباي أو التحويل البنكي مع صورة الإيصال، وأرسل سند تحصيل منسّق للمستأجر بضغطة زر.',
        },
        {
          id: 'expenses',
          title: 'المصروفات وصافي التدفق النقدي',
          description:
            'سجّل الصيانة والسباكة والمرافق على العمارة أو على شقة محددة، واعرف الربح الحقيقي لكل عقار.',
        },
      ],
      reportsHeading: '6 تقارير جاهزة للطباعة والتصدير إلى Excel و CSV',
      reportsList: [
        'تحصيل الإيجار',
        'الأرصدة المستحقة',
        'الإيجار المتأخر',
        'المصروفات',
        'ربحية كل عقار',
        'التدفق النقدي الشهري',
      ],
      exportNote: 'جاهزة للمشاركة مع المحاسب أو الشركاء بضغطة زر',
    },
    guideSection: {
      title: 'دليل المستخدم (PDF) — تعلّم المنصة في دقائق',
      subtitle:
        'دليل عملي مصوّر يشرح لك خطوة بخطوة كيفية تسجيل عقاراتك، إنشاء العقود، تحصيل الإيجار، واستخراج التقارير.',
      coverTitle: 'دليل المالك لاستخدام إيرادي',
      highlights: [
        'خطوات البدء وإضافة العقارات والوحدات',
        'تفعيل العقود، زيادة الإيجار، وحساب التأمين',
        'تحصيل الإيجارات وإرسال إيصالات PDF وواتساب',
        'شرح حالات الأقساط وقراءة التقارير الستة',
      ],
      downloadPrimaryPdf: 'تحميل الدليل العربي (PDF)',
      downloadAltPdf: 'النسخة الإنجليزية (PDF)',
      openInteractiveGuide: 'تصفح الدليل هنا',
      primaryPdfHref: '/docs/eirady-user-guide-ar.pdf',
      altPdfHref: '/docs/eirady-user-guide-en.pdf',
    },
    roadmapSection: {
      title: 'خارطة التطوير القادمة ضمن باقات إيرادي',
      subtitle:
        'نبني إيرادي خطوة بخطوة مع ملاك العقارات في مصر — اشترك الآن واستفد من الإضافات القادمة تلقائياً حسب باقتك.',
      statusLabel: 'قيد التطوير',
      items: [
        {
          id: 'reminders',
          tierBadge: 'Starter / Pro',
          title: 'تذكيرات الإيجار عبر واتساب و SMS والبريد',
          description:
            'إرسال تنبيهات تلقائية مهذبة للمستأجر قبل الاستحقاق وعند التأخر مع رابط الإيصال فور السداد.',
        },
        {
          id: 'contracts',
          tierBadge: 'Starter / Pro',
          title: 'تجديد العقود وقوالب عقود إيجار عربية PDF',
          description:
            'متابعة العقود التي تقترب من الانتهاء وتوليد عقد إيجار عربي منسق جاهز للطباعة والتوقيع.',
        },
        {
          id: 'portal',
          tierBadge: 'Pro',
          title: 'بوابة الخدمة الذاتية للمستأجر',
          description:
            'رابط خاص لكل مستأجر لمراجعة أرصدته وتحميل إيصالاته ورفع صورة تحويل إنستاباي لاعتمادها.',
        },
        {
          id: 'maintenance',
          tierBadge: 'Pro',
          title: 'طلبات الصيانة ودليل الفنيين',
          description:
            'تسجيل بلاغات الصيانة بالصور وتعيين السباك أو الكهربائي وتحويل التكلفة لمصروف بضغطة زر.',
        },
        {
          id: 'utilities',
          tierBadge: 'Business',
          title: 'قراءات عدادات المرافق وإعادة الفوترة',
          description:
            'تسجيل قراءات الكهرباء والمياه والغاز المشتركة وتوزيعها على وحدات العمارة ضمن مستحقات المستأجر.',
        },
      ],
      segmentsTitle: 'مصمم لكل حجم محفظة إيجارية في مصر',
      segments: [
        {
          unitsRange: '1 – 3 وحدات',
          title: 'المالك الفردي',
          quote:
            'وداعاً لنسيان مواعيد الزيادة السنوية أو خلط مبلغ التأمين بمصروفات الشهر.',
          recommendedTier: 'الباقة المجانية',
        },
        {
          unitsRange: '4 – 6 وحدات',
          title: 'ملاك الشقق والبيوت العائلية الصغيرة',
          quote:
            'كشف حساب واضح لكل شقة وتقارير Excel جاهزة لتقسيم صافي الإيراد بين الورثة أو الشركاء.',
          recommendedTier: 'الباقة الأساسية (149 ج.م/شهر)',
        },
        {
          unitsRange: '7 – 100 وحدة',
          title: 'ملاك العمارات ومكاتب إدارة الأملاك',
          quote:
            'متابعة يومية للمتأخرات، إيصالات رسمية باسم المكتب، وسجل مراجعة يحمي من أي خطأ إدخال.',
          recommendedTier: 'الاحترافية والأعمال (349 – 799 ج.م/شهر)',
        },
      ],
    },
    pricingPreview: {
      viewFullComparison: 'عرض جدول المقارنة الكامل والأسئلة الشائعة',
    },
    finalCta: {
      title: 'جاهز لتنظيم إيجارات عقاراتك بوضوح؟',
      subtitle:
        'ابدأ تجربتك المجانية للباقة الاحترافية لمدة 14 يوماً بدون بطاقة بنكية — أو استمر على الباقة المجانية حتى 3 وحدات.',
      primaryGuest: 'ابدأ تجربة 14 يوماً مجاناً',
      primaryAuth: 'الذهاب للوحة التحكم',
      secondaryContact: 'تحدث مع فريق إيرادي',
      secondaryPdf: 'تحميل دليل المستخدم (PDF)',
    },
    footer: {
      description:
        'منصة مالية لملاك العقارات في مصر لمتابعة الإيجارات، المتأخرات، التأمين، المصروفات، وصافي الأرباح بالجنيه المصري.',
      egyptBadge: 'مصمم لملاك العقارات في مصر • بالجنيه المصري (EGP)',
      columns: {
        product: 'المنصة',
        resources: 'المصادر والأدلة',
        company: 'الشركة والتواصل',
        legal: 'السياسات القانونية',
      },
      howItWorksLabel: 'كيف يعمل إيرادي',
      engineLabel: 'المحرك المالي',
      pricingLabel: 'الأسعار والباقات',
      mobileAppLabel: 'تطبيق الموبايل (قريباً)',
      aboutLabel: 'عن إيرادي',
      faqLabel: 'الأسئلة الشائعة',
      contactLabel: 'تواصل معنا',
      arabicPdfLabel: 'دليل المستخدم — العربية (PDF)',
      englishPdfLabel: 'دليل المستخدم — English (PDF)',
      webGuideLabel: 'قراءة الدليل عبر المتصفح',
      termsLabel: 'شروط الاستخدام',
      privacyLabel: 'سياسة الخصوصية',
      refundLabel: 'سياسة الاسترداد',
      copyright: '© 2026 إيرادي (Eirady). جميع الحقوق محفوظة.',
    },
  },
  en: {
    nav: {
      howItWorks: 'How It Works',
      features: 'Features',
      pricing: 'Pricing',
      about: 'About',
      faq: 'FAQs',
      contact: 'Contact',
      userGuide: 'User Guide',
      skipToContent: 'Skip to main content',
      signIn: 'Sign in',
      createAccount: 'Start free trial',
      openDashboard: 'Open Dashboard',
      menuLabel: 'Menu',
    },
    hero: {
      badge: 'Financial property management for Egypt — 14-day free Pro trial',
      headline: 'Track your rent, overdue balances, and real property profit in one place.',
      subheadline:
        'Replace messy spreadsheets and WhatsApp threads with a clear system that generates monthly rent schedules automatically, keeps security deposits separate, and creates instant receipts and Excel reports.',
      primaryCtaGuest: 'Start 14-day free trial',
      primaryCtaAuth: 'Open Dashboard',
      secondaryCtaPdf: 'View plans & EGP pricing',
      demoTitle: 'See how Eirady works in 3 steps',
      demoNextStepLabel: 'Next step',
      demoRestartLabel: 'Replay flow',
      demoSteps: [
        {
          id: 'lease',
          stepNumber: '1',
          tabLabel: 'Activate Lease',
          headline: 'Unit updates to Occupied and monthly rent dues are created automatically',
          propertyLabel: 'Maadi Building',
          unitCode: 'Unit 302',
          rows: [
            {
              label: 'Monthly rent',
              amount: '12,000 EGP',
              tone: 'neutral',
              statusLabel: 'Active',
            },
            {
              label: 'Security deposit (tracked separately)',
              amount: '24,000 EGP',
              tone: 'amber',
              statusLabel: 'Held',
            },
            {
              label: 'March remaining balance',
              amount: '4,000 EGP',
              tone: 'crimson',
              statusLabel: 'Overdue',
            },
          ],
        },
        {
          id: 'payment',
          stepNumber: '2',
          tabLabel: 'Record Payment',
          headline: 'A 20,000 EGP transfer clears oldest dues first and saves the extra credit',
          propertyLabel: 'InstaPay',
          unitCode: 'Unit 302',
          rows: [
            {
              label: 'March balance cleared',
              amount: '4,000 EGP',
              tone: 'emerald',
              statusLabel: 'Paid',
            },
            {
              label: 'April rent cleared',
              amount: '12,000 EGP',
              tone: 'emerald',
              statusLabel: 'Paid',
            },
            {
              label: 'Saved for next month',
              amount: '4,000 EGP',
              tone: 'amber',
              statusLabel: 'Credit',
            },
          ],
        },
        {
          id: 'cashflow',
          stepNumber: '3',
          tabLabel: 'Net Profit',
          headline: 'Subtract expenses to see true profit and share a clean receipt',
          propertyLabel: 'April Summary',
          unitCode: 'Unit 302',
          rows: [
            {
              label: 'Rent collected',
              amount: '20,000 EGP',
              tone: 'emerald',
              statusLabel: 'Inflow',
            },
            {
              label: 'Plumbing repair',
              amount: '- 1,450 EGP',
              tone: 'crimson',
              statusLabel: 'Expense',
            },
            {
              label: 'Real net profit',
              amount: '18,550 EGP',
              tone: 'emerald',
              statusLabel: 'Net',
            },
          ],
        },
      ],
    },
    lifecycle: {
      title: 'How Eirady works in 4 simple steps',
      subtitle: 'From adding your first apartment to seeing your net profit — every step connects automatically.',
      visualAlt: 'Diagram showing how Eirady connects buildings, leases, rent schedules, payments, and reports',
      stages: [
        {
          step: '1',
          id: 'portfolio',
          title: 'Add properties & units',
          description: 'List your buildings, apartments, or shops and see occupied vs. vacant units automatically.',
        },
        {
          step: '2',
          id: 'lease',
          title: 'Add tenant & lease',
          description: 'Set monthly rent, due date, and attach the signed contract — monthly dues generate automatically.',
        },
        {
          step: '3',
          id: 'payments',
          title: 'Record rent & send receipt',
          description: 'Log Cash, InstaPay, or Bank Transfers and send a clean PDF or WhatsApp receipt in one click.',
        },
        {
          step: '4',
          id: 'reports',
          title: 'Track expenses & profit',
          description: 'Log maintenance or utility costs and export your monthly financial reports to Excel anytime.',
        },
      ],
    },
    engine: {
      title: 'How Eirady keeps your numbers accurate',
      subtitle: 'Three simple rules that prevent spreadsheet mistakes and keep every balance crystal clear.',
      tabs: {
        split: {
          label: 'Automatic payment split',
          title: 'One payment clears overdue rent, settles this month, and saves extra credit',
          description:
            'When a tenant pays more than one month at once, Eirady pays off the oldest unpaid balance first and keeps any leftover amount as credit for the next month.',
          incomingLabel: 'Payment received from tenant',
          incomingAmount: '20,000 EGP',
          allocations: [
            { period: 'March unpaid remainder', amount: '4,000 EGP', badge: 'Cleared', tone: 'crimson' },
            { period: 'April monthly rent', amount: '12,000 EGP', badge: 'Paid in full', tone: 'emerald' },
            { period: 'Extra saved for May', amount: '4,000 EGP', badge: 'Advance credit', tone: 'amber' },
          ],
        },
        deposits: {
          label: 'Deposits kept separate',
          title: 'Security deposits never mix with your monthly rent income',
          description:
            'Eirady tracks deposit collections, damage deductions, and refunds in their own separate ledger so your monthly profit is always real.',
          rentalLedgerTitle: 'Your Monthly Rent Income',
          rentalLedgerItems: [
            { label: 'Rent collected', amount: '44,000 EGP' },
            { label: 'Expenses', amount: '- 5,200 EGP' },
            { label: 'Real net profit', amount: '38,800 EGP' },
          ],
          depositVaultTitle: 'Security Deposits (Separate)',
          depositVaultItems: [
            { label: 'Deposits collected', amount: '96,000 EGP' },
            { label: 'Deductions & refunds', amount: '- 16,000 EGP' },
            { label: 'Currently held', amount: '80,000 EGP' },
          ],
        },
        corrections: {
          label: 'Safe mistake fixes',
          title: 'Fix mistakes cleanly without losing your payment history',
          description:
            'Instead of deleting a wrong entry and creating confusion, you reverse it with a short note — your totals update immediately and your history stays clear.',
          steps: [
            {
              step: '1',
              title: 'Wrong entry recorded',
              detail: 'For example, a bank transfer was entered twice.',
              tone: 'emerald',
            },
            {
              step: '2',
              title: 'Reverse with a note',
              detail: 'Click Reverse and write a quick reason.',
              tone: 'amber',
            },
            {
              step: '3',
              title: 'Balances fix automatically',
              detail: 'Totals update immediately while keeping a clear record.',
              tone: 'crimson',
            },
          ],
        },
      },
    },
    features: {
      title: 'Everything you need to manage your rentals',
      subtitle: 'Built for both Arabic and English with Light and Dark mode.',
      items: [
        {
          id: 'portfolio',
          title: 'Properties, Leases & Rent Increases',
          description:
            'Attach signed contracts, apply annual rent increases to future months only, and prevent overlapping leases on the same unit.',
        },
        {
          id: 'schedules',
          title: 'Due & Overdue Alerts',
          description:
            'See every morning who paid, who is overdue, and what rent is coming up in the next 30 days.',
        },
        {
          id: 'payments',
          title: 'PDF & WhatsApp Receipts',
          description:
            'Record Cash, InstaPay, or Bank Transfers with receipt screenshots and share a clean receipt in one click.',
        },
        {
          id: 'expenses',
          title: 'Expenses & Real Net Profit',
          description:
            'Track repairs, maintenance, and utility bills per building or unit to know what each property really earns.',
        },
      ],
      reportsHeading: '6 ready-to-export Excel & CSV financial reports',
      reportsList: [
        'Rent Collection',
        'Outstanding Balances',
        'Overdue Rent',
        'Expenses',
        'Property Profitability',
        'Monthly Cash Flow',
      ],
      exportNote: 'Download anytime for your records or accountant',
    },
    guideSection: {
      title: 'Free User Guide (PDF) — Get started in minutes',
      subtitle:
        'A clear, step-by-step handbook showing you how to set up your properties, activate leases, collect rent, and export reports.',
      coverTitle: 'Eirady Landlord User Guide',
      highlights: [
        'Setting up your account, properties, and units',
        'Activating leases, rent increases, and security deposits',
        'Recording payments and sharing PDF / WhatsApp receipts',
        'Understanding rent statuses and exporting all 6 reports',
      ],
      downloadPrimaryPdf: 'Download English Guide (PDF)',
      downloadAltPdf: 'Arabic Guide (PDF)',
      openInteractiveGuide: 'Read online',
      primaryPdfHref: '/docs/eirady-user-guide-en.pdf',
      altPdfHref: '/docs/eirady-user-guide-ar.pdf',
    },
    roadmapSection: {
      title: 'Upcoming modules on the Eirady roadmap',
      subtitle:
        'We ship continuously for landlords in Egypt — subscribe today and unlock upcoming modules automatically as they launch on your tier.',
      statusLabel: 'In roadmap',
      items: [
        {
          id: 'reminders',
          tierBadge: 'Starter / Pro',
          title: 'Automated WhatsApp, SMS & Email Reminders',
          description:
            'Send polite Arabic/English reminders before due dates and on arrears, with instant receipt links.',
        },
        {
          id: 'contracts',
          tierBadge: 'Starter / Pro',
          title: 'Lease Renewals & Arabic PDF Contract Templates',
          description:
            'Track 90/60/30-day expiries, renew with one click, and generate print-ready Arabic lease contracts.',
        },
        {
          id: 'portal',
          tierBadge: 'Pro',
          title: 'Tenant Self-Service Portal',
          description:
            'Share a passwordless link so tenants can view balances, download receipts, and upload InstaPay proof.',
        },
        {
          id: 'maintenance',
          tierBadge: 'Pro',
          title: 'Maintenance Work Orders & Vendors',
          description:
            'Track unit repair tickets with photos, assign plumbers/electricians, and convert resolved jobs into expenses.',
        },
        {
          id: 'utilities',
          tierBadge: 'Business',
          title: 'Utilities & Meter Readings Re-billing',
          description:
            'Log electricity, water, and gas readings and allocate utility charges cleanly onto tenant receivables.',
        },
      ],
      segmentsTitle: 'Sized for every rental portfolio in Egypt',
      segments: [
        {
          unitsRange: '1 – 3 units',
          title: 'Individual apartment owners',
          quote:
            'Never mix security deposits with monthly spend or forget an annual rent increase date again.',
          recommendedTier: 'Free Plan',
        },
        {
          unitsRange: '4 – 6 units',
          title: 'Small family houses & growing landlords',
          quote:
            'Crystal-clear unit ledgers and one-click Excel statements ready to share with co-owners or accountants.',
          recommendedTier: 'Starter (149 EGP / mo)',
        },
        {
          unitsRange: '7 – 100 units',
          title: 'Building owners & property managers',
          quote:
            'Morning arrears visibility, branded office receipts, and an immutable audit log across every collection.',
          recommendedTier: 'Pro & Business (349 – 799 EGP / mo)',
        },
      ],
    },
    pricingPreview: {
      viewFullComparison: 'See full feature comparison & billing FAQ',
    },
    finalCta: {
      title: 'Ready to bring financial clarity to your rental portfolio?',
      subtitle:
        'Start your 14-day Pro trial with no credit card required — or stay free forever up to 3 units.',
      primaryGuest: 'Start 14-day free trial',
      primaryAuth: 'Open Dashboard',
      secondaryContact: 'Talk to the Eirady team',
      secondaryPdf: 'Download User Guide (PDF)',
    },
    footer: {
      description:
        'Financial-first property management for landlords in Egypt — rent schedules, arrears, isolated deposits, expenses, and net profit in EGP.',
      egyptBadge: 'Built for landlords in Egypt • Priced in EGP',
      columns: {
        product: 'Product',
        resources: 'Resources',
        company: 'Company',
        legal: 'Legal',
      },
      howItWorksLabel: 'How Eirady Works',
      engineLabel: 'Financial Engine',
      pricingLabel: 'Pricing & Plans',
      mobileAppLabel: 'Mobile App (Soon)',
      aboutLabel: 'About Us',
      faqLabel: 'FAQs',
      contactLabel: 'Contact Us',
      arabicPdfLabel: 'User Guide — Arabic (PDF)',
      englishPdfLabel: 'User Guide — English (PDF)',
      webGuideLabel: 'Read guide online',
      termsLabel: 'Terms of Service',
      privacyLabel: 'Privacy Policy',
      refundLabel: 'Refund Policy',
      copyright: '© 2026 Eirady (إيرادي). All rights reserved.',
    },
  },
};
