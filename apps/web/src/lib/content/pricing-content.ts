import {
  ORDERED_PLANS,
  type PlanCode,
  type SupportedLocale,
  TRIAL_DAYS,
} from '@eirady/shared';

export interface PlanMarketingCopy {
  name: string;
  audience: string;
  ctaGuest: string;
  ctaAuth: string;
  badge?: string;
  highlights: readonly string[];
}

export interface ComparisonRow {
  label: string;
  roadmap?: boolean;
  values: Record<PlanCode, string | boolean>;
}

export interface ComparisonGroup {
  title: string;
  rows: readonly ComparisonRow[];
}

export interface PricingFaqItem {
  question: string;
  answer: string;
}

export interface PricingPageCopy {
  metaTitle: string;
  metaDescription: string;
  headerBadge: string;
  title: string;
  subtitle: string;
  monthlyLabel: string;
  annualLabel: string;
  annualSaveBadge: string;
  perMonthSuffix: string;
  perYearSuffix: string;
  billedAnnuallyNote: string;
  freeForeverNote: string;
  paymentMethodsLabel: string;
  paymentMethods: readonly string[];
  trialGuarantee: string;
  plans: Record<PlanCode, PlanMarketingCopy>;
  comparisonTitle: string;
  comparisonSubtitle: string;
  roadmapBadge: string;
  comparisonGroups: readonly ComparisonGroup[];
  faqTitle: string;
  faqSubtitle: string;
  faqs: readonly PricingFaqItem[];
}

export const PRICING_CONTENT: Record<SupportedLocale, PricingPageCopy> = {
  ar: {
    metaTitle: 'الأسعار والباقات',
    metaDescription:
      'باقات إيرادي المرنة بالجنيه المصري لملاك العقارات وشركات إدارة الأملاك في مصر — ابدأ تجربتك المجانية لباقة Pro لمدة 14 يوماً بدون بطاقة بنكية.',
    headerBadge: `تجربة مجانية لباقة Pro لمدة ${TRIAL_DAYS} يوماً — بدون بطاقة بنكية`,
    title: 'باقات واضحة بالجنيه المصري تنمو مع محفظتك العقارية',
    subtitle:
      'ابدأ مجاناً بدون بطاقة ائتمان. جميع الباقات تحفظ سجلاتك المحاسبية بدقة وتفصل التأمين عن الإيجار — وادفع بالبطاقات البنكية أو المحافظ الإلكترونية أو فوري.',
    monthlyLabel: 'دفع شهري',
    annualLabel: 'دفع سنوي',
    annualSaveBadge: 'شهرين مجاناً',
    perMonthSuffix: 'ج.م / شهرياً',
    perYearSuffix: 'ج.م / سنوياً',
    billedAnnuallyNote: 'يُدفع سنوياً (توفير شهرين كاملين)',
    freeForeverNote: 'مجانية دائماً حتى 3 وحدات',
    paymentMethodsLabel: 'وسائل الدفع المتاحة عبر Paymob مصر:',
    paymentMethods: [
      'بطاقات فيزا وماستركارد وميزة',
      'فودافون وأورنج واتصالات كاش',
      'منافذ فوري وأمان',
    ],
    trialGuarantee:
      'بياناتك ملكك دائماً: حتى عند انتهاء الاشتراك أو العودة للباقة المجانية، تظل جميع عقودك ومدفوعاتك السابقة محفوظة ومتاحة للاطلاع.',
    plans: {
      FREE: {
        name: 'المجانية',
        audience: 'للمالك الفردي (1 إلى 3 وحدات) لتنظيم الحسابات بعيداً عن الدفاتر',
        ctaGuest: 'ابدأ مجاناً',
        ctaAuth: 'الباقة الأساسية المجانية',
        highlights: [
          'عقار واحد وحتى 3 شقق أو وحدات',
          'مواعيد الإيجار وتوزيع الدفعات تلقائياً (الأقدم أولاً)',
          'فصل مبلغ التأمين وإيصالات PDF وواتساب',
          '3 تقارير مالية أساسية عبر المتصفح',
          'مساحة تخزين مرفقات 200 ميجابايت',
        ],
      },
      STARTER: {
        name: 'الأساسية (Starter)',
        audience: 'لملاك الشقق والبيوت العائلية الصغيرة حتى 6 وحدات و3 عقارات',
        ctaGuest: 'ابدأ تجربة 14 يوماً مجاناً',
        ctaAuth: 'اختر الباقة الأساسية',
        highlights: [
          'حتى 6 وحدات إيجارية عبر 3 عقارات',
          'التقارير المالية الستة كاملة + تصدير Excel و CSV',
          'إيصالات باسمك أو اسم مكتبك بدون شعار إيرادي',
          'توثيق حالة الوحدة بالصور والعدادات (استلام، دوري، وتسليم) ومقارنة قبل وبعد',
          'متابعة طلبات الصيانة بالصور وربط التكلفة بالمصروفات وخصم التأمين تلقائياً',
          'مساحة تخزين عقود وإيصالات 2 جيجابايت',
          'قريباً: تنبيهات البريد وسير عمل تجديد العقود',
        ],
      },
      PRO: {
        name: 'الاحترافية (Pro)',
        audience: 'الخيار الأنسب لملاك العمارات العائلية والمحافظ النشطة حتى 25 وحدة',
        badge: 'الأكثر اختياراً',
        ctaGuest: 'ابدأ تجربة Pro مجاناً',
        ctaAuth: 'ترقية إلى الباقة الاحترافية',
        highlights: [
          'حتى 25 وحدة إيجارية وعدد غير محدود من العقارات',
          'جميع التقارير وتصدير Excel وإيصالات باسمك التجاري',
          'مساحة تخزين مرفقات 10 جيجابايت + دعم أولوية عبر واتساب',
          'قريباً: 300 رسالة تذكير واتساب/SMS شهرياً للمستأجرين',
          'قريباً: نماذج عقود عربية PDF وبوابة المستأجر',
        ],
      },
      BUSINESS: {
        name: 'الأعمال (Business)',
        audience: 'لمكاتب إدارة الأملاك والأبراج والمحافظ الكبيرة حتى 100 وحدة',
        ctaGuest: 'ابدأ تجربة 14 يوماً مجاناً',
        ctaAuth: 'ترقية إلى باقة الأعمال',
        highlights: [
          'حتى 100 وحدة إيجارية وعقارات غير محدودة',
          'مساحة تخزين ضخمة 50 جيجابايت للأرشيف التعاقدي',
          'دعم مخصص عبر واتساب وجلسة تهيئة للمحفظة',
          'قريباً: 1,500 رسالة تذكير واتساب/SMS شهرياً',
          'قريباً: قراءات عدادات المرافق وإعادة فوترتها للمستأجرين',
        ],
      },
    },
    comparisonTitle: 'مقارنة تفصيلية بين الباقات',
    comparisonSubtitle:
      'كل ما هو متاح اليوم في المحرك المالي وما يُضاف تباعاً ضمن خارطة طريق إيرادي.',
    roadmapBadge: 'قريباً',
    comparisonGroups: [
      {
        title: 'حدود المحفظة والتخزين',
        rows: [
          {
            label: 'عدد الوحدات النشطة',
            values: { FREE: '3 وحدات', STARTER: '6 وحدات', PRO: '25 وحدة', BUSINESS: '100 وحدة' },
          },
          {
            label: 'عدد العقارات النشطة',
            values: { FREE: 'عقار واحد', STARTER: '3 عقارات', PRO: 'غير محدود', BUSINESS: 'غير محدود' },
          },
          {
            label: 'مساحة حفظ العقود وصور التحويلات',
            values: { FREE: '200 ميجابايت', STARTER: '2 جيجابايت', PRO: '10 جيجابايت', BUSINESS: '50 جيجابايت' },
          },
        ],
      },
      {
        title: 'الإيجارات والتقارير والإيصالات (متاح الآن)',
        rows: [
          {
            label: 'تجهيز مواعيد الإيجار وتوزيع الدفعات تلقائياً (الأقدم أولاً)',
            values: { FREE: true, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'حساب منفصل للتأمين وإلغاء الأخطاء بأمان مع حفظ السجل',
            values: { FREE: true, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'التقارير المتاحة',
            values: {
              FREE: '3 تقارير أساسية',
              STARTER: '6 تقارير كاملة',
              PRO: '6 تقارير كاملة',
              BUSINESS: '6 تقارير كاملة',
            },
          },
          {
            label: 'تصدير التقارير إلى Excel (.xlsx) و CSV',
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'إيصالات باسمك أو اسم مكتبك بدون شعار إيرادي',
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'توثيق حالة الوحدة بالصور وقراءات العدادات (استلام، دوري، وتسليم + قبل/بعد)',
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'متابعة طلبات الصيانة بالصور وربطها بالمصروفات وخصم التأمين',
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'الزيادة السنوية التلقائية للإيجار وتنبيهاتها',
            values: { FREE: true, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'تنبيهات مواعيد الدفع والمتأخرات داخل المنصة',
            values: { FREE: true, STARTER: true, PRO: true, BUSINESS: true },
          },
        ],
      },
      {
        title: 'الأتمتة والخدمات المتقدمة (خارطة الطريق القادمة)',
        rows: [
          {
            label: 'سير عمل تجديد العقود وتنبيهات انتهاء المدة',
            roadmap: true,
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'تذكيرات الإيجار التلقائية للمستأجرين (واتساب / SMS / بريد)',
            roadmap: true,
            values: {
              FREE: false,
              STARTER: 'بريد إلكتروني',
              PRO: '300 رسالة / شهر',
              BUSINESS: '1,500 رسالة / شهر',
            },
          },
          {
            label: 'قوالب عقود إيجار عربية جاهزة للطباعة (PDF)',
            roadmap: true,
            values: { FREE: false, STARTER: false, PRO: true, BUSINESS: true },
          },
          {
            label: 'بوابة المستأجر لعرض الرصيد والإيصالات ورفع إثبات التحويل',
            roadmap: true,
            values: { FREE: false, STARTER: false, PRO: true, BUSINESS: true },
          },
          {
            label: 'فواتير المرافق وقراءات العدادات (كهرباء / مياه / غاز)',
            roadmap: true,
            values: { FREE: false, STARTER: false, PRO: false, BUSINESS: true },
          },
        ],
      },
    ],
    faqTitle: 'أسئلة شائعة حول الاشتراك والفوترة',
    faqSubtitle: 'إجابات واضحة ومباشرة قبل أن تبدأ.',
    faqs: [
      {
        question: 'كيف تعمل الفترة التجريبية المجانية لمدة 14 يوماً؟',
        answer:
          'بمجرد إنشاء حسابك، تحصل تلقائياً على جميع مزايا الباقة الاحترافية (Pro) لمدة 14 يوماً دون إدخال أي بطاقة بنكية. إذا لم تشترك في باقة مدفوعة بعد انتهاء التجربة، يتحول حسابك تلقائياً إلى الباقة المجانية.',
      },
      {
        question: 'ماذا يحدث لعقاراتي وبياناتي إذا ألغيت الاشتراك أو عدت للباقة المجانية؟',
        answer:
          'لا نحذف أي سجل ولا نغلق حسابك أبداً. تبقى جميع عقاراتك (حتى لو كانت أكثر من عقار واحد) ووحداتك وعقودك السابقة متاحة للقراءة بالكامل، ويمكنك الاستمرار في تحصيل الإيجار وتسجيل المصروفات والتأمينات وتمديد مدة العقود النشطة القائمة. ما يتوقف مؤقتاً فقط هو إضافة عقارات أو وحدات جديدة، أو إنشاء/تفعيل عقود جديدة، أو رفع مرفقات فوق 200 ميجابايت، وتصدير Excel وتخصيص شعار الإيصالات حتى الترقية.',
      },
      {
        question: 'لدي أكثر من عقار أو أكثر من 3 وحدات — كيف أعود لاستخدام حدود الباقة المجانية؟',
        answer:
          'تتيح الباقة المجانية عقاراً واحداً نشطاً وحتى 3 وحدات نشطة. إذا كنت تدير أكثر من ذلك بعد إلغاء الاشتراك، يمكنك ببساطة أرشفة العقارات أو الوحدات الشاغرة الإضافية (مع احتفاظك بكامل سجلها المالي). بمجرد الأرشفة تُستبعد وحداتها تلقائياً من حد الباقة، وتتمكن فوراً من إضافة عقود جديدة على عقارك النشط — ويمكنك استعادة العقارات المؤرشفة في أي وقت عند الترقية مجدداً.',
      },
      {
        question: 'ما هي طرق الدفع المتاحة داخل مصر؟',
        answer:
          'ندعم الدفع بالجنيه المصري عبر بوابة Paymob المرخصة: البطاقات البنكية المصرية والدولية (Visa / Mastercard / ميزة)، المحافظ الإلكترونية (فودافون كاش وأورنج كاش واتصالات كاش)، والدفع النقدي عبر فوري وأمان.',
      },
      {
        question: 'هل أفقد الأيام المتبقية إذا جددت اشتراكي مبكراً أو رقّيت باقتي؟',
        answer:
          'لا. عند تجديد نفس الباقة مبكراً تُضاف المدة الجديدة كاملة بعد تاريخ انتهاء فترتك الحالية. وعند الترقية إلى باقة أعلى أثناء سريان اشتراكك، يُحسب الرصيد غير المستخدم من فترتك الحالية كخصم تلقائي من قيمة الباقة الأعلى.',
      },
      {
        question: 'هل يمكنني إلغاء الاشتراك في أي وقت؟',
        answer:
          'نعم بضغطة زر من إعدادات الفوترة. عند الإلغاء يظل اشتراكك المدفوع فعالاً بالكامل حتى آخر يوم في الفترة المدفوعة، ثم يعود الحساب تلقائياً للباقة المجانية دون أي رسوم إضافية.',
      },
    ],
  },
  en: {
    metaTitle: 'Pricing & Plans',
    metaDescription:
      'Transparent EGP pricing for landlords and property managers in Egypt. Start with a 14-day Pro free trial — no credit card required.',
    headerBadge: `${TRIAL_DAYS}-day free Pro trial on every new account — no card required`,
    title: 'Clear EGP plans built to match the size of your portfolio',
    subtitle:
      'Start free in under a minute. Every plan keeps your rent records and security deposits clear and accurate — pay easily via Egyptian cards, mobile wallets, or Fawry.',
    monthlyLabel: 'Monthly',
    annualLabel: 'Annual',
    annualSaveBadge: '2 months free',
    perMonthSuffix: 'EGP / month',
    perYearSuffix: 'EGP / year',
    billedAnnuallyNote: 'Billed annually (2 months free)',
    freeForeverNote: 'Free forever up to 3 units',
    paymentMethodsLabel: 'Supported payment methods via Paymob Egypt:',
    paymentMethods: [
      'Visa, Mastercard & Meeza cards',
      'Vodafone, Orange & Etisalat Cash wallets',
      'Fawry & Aman kiosks',
    ],
    trialGuarantee:
      'Your records always stay yours: if a trial or subscription ends, all existing leases and payment history stay safe and you can still record payments on active leases.',
    plans: {
      FREE: {
        name: 'Free',
        audience: 'For individual landlords with 1–3 units replacing spreadsheets',
        ctaGuest: 'Start for free',
        ctaAuth: 'Included free plan',
        highlights: [
          '1 property and up to 3 active units',
          'Automatic monthly rent dates & oldest-first payment split',
          'Separate security deposits & PDF / WhatsApp receipts',
          '3 basic reports online',
          '200 MB file storage',
        ],
      },
      STARTER: {
        name: 'Starter',
        audience: 'For growing landlords & small houses managing up to 6 units across 3 properties',
        ctaGuest: 'Start 14-day free trial',
        ctaAuth: 'Choose Starter',
        highlights: [
          'Up to 6 active units across 3 properties',
          'All 6 financial reports + Excel (.xlsx) & CSV exports',
          'Custom business name on receipts (no Eirady badge)',
          'Move-in, periodic & move-out unit inspections with photos, meters & before/after comparison',
          'Maintenance ticket tracking with photos & automatic expense or deposit-deduction settlement',
          '2 GB contract & receipt storage',
          'Roadmap: Email reminders & lease renewal workflow',
        ],
      },
      PRO: {
        name: 'Pro',
        audience: 'Best for family buildings & active portfolios up to 25 units',
        badge: 'Most Popular',
        ctaGuest: 'Start free Pro trial',
        ctaAuth: 'Upgrade to Pro',
        highlights: [
          'Up to 25 active units & unlimited properties',
          'All 6 financial reports, Excel exports & custom receipt branding',
          '10 GB storage + priority WhatsApp support',
          'Roadmap: 300 WhatsApp / SMS tenant reminders per month',
          'Roadmap: Arabic PDF contract templates & tenant self-service portal',
        ],
      },
      BUSINESS: {
        name: 'Business',
        audience: 'For property management offices, towers & larger portfolios up to 100 units',
        ctaGuest: 'Start 14-day free trial',
        ctaAuth: 'Upgrade to Business',
        highlights: [
          'Up to 100 active units & unlimited properties',
          '50 GB storage for full contract & receipt archives',
          'Priority WhatsApp support + portfolio onboarding call',
          'Roadmap: 1,500 WhatsApp / SMS reminders per month',
          'Roadmap: Utility meter readings & tenant re-billing',
        ],
      },
    },
    comparisonTitle: 'Full plan comparison',
    comparisonSubtitle:
      'Everything live today in the financial engine plus upcoming modules mapped by tier.',
    roadmapBadge: 'Soon',
    comparisonGroups: [
      {
        title: 'Portfolio & Storage Limits',
        rows: [
          {
            label: 'Active rental units',
            values: { FREE: '3 units', STARTER: '6 units', PRO: '25 units', BUSINESS: '100 units' },
          },
          {
            label: 'Active properties',
            values: { FREE: '1 property', STARTER: '3 properties', PRO: 'Unlimited', BUSINESS: 'Unlimited' },
          },
          {
            label: 'Contract & receipt storage',
            values: { FREE: '200 MB', STARTER: '2 GB', PRO: '10 GB', BUSINESS: '50 GB' },
          },
        ],
      },
      {
        title: 'Rent Tracking, Reports & Receipts (Live Today)',
        rows: [
          {
            label: 'Automatic monthly rent dates & oldest-first payment split',
            values: { FREE: true, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'Separate security deposit tracking & safe payment undo',
            values: { FREE: true, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'Financial reports access',
            values: {
              FREE: '3 basic reports',
              STARTER: 'All 6 reports',
              PRO: 'All 6 reports',
              BUSINESS: 'All 6 reports',
            },
          },
          {
            label: 'Export reports to Excel (.xlsx) & CSV',
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'Custom business branding on tenant receipts',
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'Move-in, periodic & move-out unit inspections with photos & before/after comparison',
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'Maintenance ticket tracking with photos, linked expenses & deposit deductions',
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'Automatic annual / periodic rent escalation & reminders',
            values: { FREE: true, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'Daily in-app due & overdue alerts',
            values: { FREE: true, STARTER: true, PRO: true, BUSINESS: true },
          },
        ],
      },
      {
        title: 'Automation & Operations Modules (Upcoming Roadmap)',
        rows: [
          {
            label: 'Lease expiry pipeline & one-click renewal workflow',
            roadmap: true,
            values: { FREE: false, STARTER: true, PRO: true, BUSINESS: true },
          },
          {
            label: 'Automated tenant rent reminders (WhatsApp / SMS / Email)',
            roadmap: true,
            values: {
              FREE: false,
              STARTER: 'Email only',
              PRO: '300 msgs / mo',
              BUSINESS: '1,500 msgs / mo',
            },
          },
          {
            label: 'Arabic e-contract templates with instant PDF generation',
            roadmap: true,
            values: { FREE: false, STARTER: false, PRO: true, BUSINESS: true },
          },
          {
            label: 'Tenant self-service portal (balances, receipts & transfer proof)',
            roadmap: true,
            values: { FREE: false, STARTER: false, PRO: true, BUSINESS: true },
          },
          {
            label: 'Utility bills & meter readings re-billed to tenants',
            roadmap: true,
            values: { FREE: false, STARTER: false, PRO: false, BUSINESS: true },
          },
        ],
      },
    ],
    faqTitle: 'Frequently asked questions',
    faqSubtitle: 'Straightforward answers on trials, payments, and data ownership.',
    faqs: [
      {
        question: 'How does the 14-day free trial work?',
        answer:
          'Every new landlord account gets full Pro access for 14 days automatically — no credit card required. If you choose not to upgrade when the trial ends, your account moves cleanly to the Free plan.',
      },
      {
        question: 'What happens to my properties and records if I cancel or downgrade to Free?',
        answer:
          'We never delete your records or lock you out of your ledger. Even if you manage multiple properties, all existing properties, units, leases, and payment history stay 100% readable — and you can continue recording rent payments, logging expenses, managing security deposits, and extending existing active leases. Only adding new properties or units, creating/activating new leases, uploading files beyond 200 MB, custom receipt branding, and Excel exports pause until you upgrade.',
      },
      {
        question: 'I have more than one property — how can I fit back inside the Free plan limits?',
        answer:
          'The Free plan covers 1 active property and up to 3 active units. If your portfolio is larger after canceling, you can archive any extra properties or vacant units (when they have no active leases). Archiving removes a building and its units from your active plan quota while keeping its entire financial ledger intact — once you are back within 1 property and 3 units, you can create new leases again or restore archived properties anytime you upgrade.',
      },
      {
        question: 'Which payment methods do you accept in Egypt?',
        answer:
          'All plans are billed in Egyptian Pounds (EGP) through Paymob Egypt, supporting Visa, Mastercard, Meeza cards, mobile wallets (Vodafone, Orange, Etisalat Cash), and Fawry / Aman kiosks.',
      },
      {
        question: 'Do I lose remaining days if I renew early or upgrade mid-cycle?',
        answer:
          'Never. Renewing the same plan early stacks the full new period onto your existing expiry date. Upgrading to a higher tier mid-cycle automatically credits your unused days toward the new plan.',
      },
      {
        question: 'Can I cancel anytime?',
        answer:
          'Yes, in one click from Billing Settings. Your paid plan stays active until the end of your current paid period, after which your account moves to the Free plan with zero extra charges.',
      },
    ],
  },
};

export { ORDERED_PLANS };
