import { TRIAL_DAYS, type SupportedLocale } from '@pms/shared';

export type FaqCategoryId =
  | 'all'
  | 'getting-started'
  | 'leases-payments'
  | 'deposits-reports'
  | 'pricing-billing'
  | 'security-data';

export interface FaqCategory {
  id: FaqCategoryId;
  label: string;
}

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategoryId, 'all'>;
  question: string;
  answer: string;
  featuredOnHome?: boolean;
}

export interface FaqPageCopy {
  metaTitle: string;
  metaDescription: string;
  headerMeta: string;
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  searchLabel: string;
  clearSearchLabel: string;
  resultsCountLabel: (count: number) => string;
  emptyTitle: string;
  emptySubtitle: string;
  emptyResetLabel: string;
  stillNeedHelpTitle: string;
  stillNeedHelpSubtitle: string;
  contactCtaLabel: string;
  guideCtaLabel: string;
  categories: readonly FaqCategory[];
  items: readonly FaqItem[];
}

export const FAQ_CONTENT: Record<SupportedLocale, FaqPageCopy> = {
  ar: {
    metaTitle: 'الأسئلة الشائعة',
    metaDescription:
      'إجابات واضحة ومباشرة حول كيفية عمل إيرادي، جداول الإيجار، الدفعات الجزئية، التأمين، التقارير، الباقات، وحماية البيانات.',
    headerMeta: 'مركز المساعدة والأسئلة الشائعة',
    title: 'كل ما تحتاج معرفته عن تشغيل محفظتك على إيرادي',
    subtitle:
      'ابحث في الإجابات حسب الموضوع — من تفعيل أول عقد إيجار حتى تصدير التقارير المالية وإدارة الاشتراك.',
    searchPlaceholder: 'ابحث في الأسئلة (مثال: تأمين، دفعة جزئية، Paymob، تصدير)…',
    searchLabel: 'بحث في الأسئلة الشائعة',
    clearSearchLabel: 'مسح البحث',
    resultsCountLabel: (count) =>
      count === 1 ? 'سؤال واحد مطابق' : `${count} أسئلة مطابقة`,
    emptyTitle: 'لم نجد سؤالاً يطابق بحثك',
    emptySubtitle:
      'جرّب كلمات أبسط أو تواصل معنا مباشرة وسنرد عليك خلال يوم عمل واحد.',
    emptyResetLabel: 'عرض جميع الأسئلة',
    stillNeedHelpTitle: 'لم تجد إجابة سؤالك؟',
    stillNeedHelpSubtitle:
      'تواصل مع فريق إيرادي مباشرة لأي استفسار عن محفظتك أو لطلب جولة عملية، أو تصفح دليل المستخدم الكامل.',
    contactCtaLabel: 'تواصل معنا',
    guideCtaLabel: 'افتح دليل المستخدم',
    categories: [
      { id: 'all', label: 'الكل' },
      { id: 'getting-started', label: 'البدء وكيف يعمل إيرادي' },
      { id: 'leases-payments', label: 'العقود والأقساط والدفعات' },
      { id: 'deposits-reports', label: 'التأمين والمصروفات والتقارير' },
      { id: 'pricing-billing', label: 'الأسعار والتجربة والفوترة' },
      { id: 'security-data', label: 'الأمان والخصوصية وتصدير البيانات' },
    ],
    items: [
      {
        id: 'what-is-eirady',
        category: 'getting-started',
        featuredOnHome: true,
        question: 'ما الذي يميز إيرادي عن جداول Excel أو برامج المحاسبة العامة؟',
        answer:
          'جداول Excel تتطلب تحديثاً يدوياً لكل قسط وتنكسر بسهولة عند الدفعات الجزئية أو تعديل الإيجار، بينما برامج المحاسبة العامة معقدة وليست مبنية لمنطق العقود والوحدات. إيرادي يربط العقار والوحدة والمستأجر والعقد تلقائياً: يولّد الأقساط الشهرية، يوزع الدفعات على الأقدم أولاً، يفصل التأمين عن الإيجار، ويصدر 6 تقارير مالية فورية بدون أي معادلات يدوية.',
      },
      {
        id: 'setup-time',
        category: 'getting-started',
        question: 'كم يستغرق تجهيز حسابي وإضافة عقاراتي لأول مرة؟',
        answer:
          'تستطيع إضافة أول عقار وتوليد وحداته (بميزة تكرار الوحدات وتحديد الأدوار دفعة واحدة) وتفعيل أول عقد خلال أقل من 5 دقائق. كما توفر إيرادي قائمة بدء تفاعلية ودليل مستخدم كامل بالعربية والإنجليزية بصيغة PDF.',
      },
      {
        id: 'arabic-english',
        category: 'getting-started',
        question: 'هل تعمل المنصة باللغتين العربية والإنجليزية؟',
        answer:
          'نعم بالكامل. يمكنك التبديل في أي وقت بين العربية (RTL) والإنجليزية (LTR)، كما تُصدر التقارير والإيصالات باللغة المختارة مع تنسيق واضح للأرقام بالجنيه المصري (EGP).',
      },
      {
        id: 'mobile-use',
        category: 'getting-started',
        question: 'هل أحتاج لتطبيق منفصل على الهاتف أم تعمل إيرادي من المتصفح؟',
        answer:
          'إيرادي تطبيق ويب متجاوب يعمل بسلاسة على الموبايل والتابلت والكمبيوتر من أي متصفح حديث، مع إمكانية مشاركة إيصالات السداد عبر واتساب وطباعة كشوف الحساب مباشرة.',
      },
      {
        id: 'auto-schedules',
        category: 'leases-payments',
        featuredOnHome: true,
        question: 'إزاي مواعيد الإيجار الشهرية بتتعمل لما أفعّل العقد؟',
        answer:
          'أول ما تفعّل عقد الإيجار وتحدد تاريخ البداية والنهاية وسعر الإيجار الشهري، الشقة بتتحول تلقائياً لـ «مؤجرة» والنظام بيجهّز كل شهور الإيجار طوال مدة العقد، ويحدّث حالتها يومياً (جاي قريب، ميعاده النهارده، مدفوع جزء منه، متأخر، مدفوع).',
      },
      {
        id: 'partial-payments',
        category: 'leases-payments',
        featuredOnHome: true,
        question: 'إيه اللي بيحصل لو المستأجر دفع جزء من الإيجار أو دفع أكتر من شهر مرة واحدة؟',
        answer:
          'لما تسجّل دفعة، إيرادي بيديك خيارين: التوزيع التلقائي (يسدّد الشهر الأقدم الأول) أو اختيار الشهور بنفسك. لو المستأجر دفع أقل من الإيجار، الشهر بيتسجّل «مدفوع جزء منه» والباقي يفضل متسجّل تلقائياً، ولو دفع زيادة بتتحفظ كـ «رصيد مقدّم» للشهور الجاية.',
      },
      {
        id: 'rent-increase',
        category: 'leases-payments',
        question: 'هل أقدر أعدّل سعر الإيجار (الزيادة السنوية) من غير ما أبوظ الشهور القديمة؟',
        answer:
          'أيوه. ميزة «تعديل سعر الإيجار» بتطبّق السعر الجديد بداية من الشهر اللي تختاره على الشهور الجاية اللي لسه ماتدفعتش بس، والشهور والدفعات القديمة بتفضل زي ما هي بدون أي تغيير.',
      },
      {
        id: 'wrong-payment',
        category: 'leases-payments',
        question: 'إزاي أصلّح دفعة أو مصروف اتسجل بالغلط؟',
        answer:
          'عشان حساباتك تفضل سليمة ومفيش حاجة تضيع، إيرادي ما بيمسحش الدفعات فجأة. بدل كده بتضغط «إلغاء الدفعة» وتكتب السبب البسيط؛ فترجع الشهور غير مدفوعة فوراً وتقدر تسجّل الرقم الصح مع حفظ السجل.',
      },
      {
        id: 'whatsapp-receipts',
        category: 'leases-payments',
        question: 'هل أقدر أبعت إيصال دفع للمستأجر على واتساب أو أطبعه؟',
        answer:
          'أيوه. لكل دفعة بتسجلها صفحة إيصال دفع إيجار جاهزة للطباعة أو الحفظ كـ PDF، مع زر نسخ رسالة منسّقة أو إرسالها مباشرة لرقم المستأجر على واتساب.',
      },
      {
        id: 'deposit-isolation',
        category: 'deposits-reports',
        featuredOnHome: true,
        question: 'إيرادي بيتعامل إزاي مع مبلغ التأمين في بداية ونهاية العقد؟',
        answer:
          'إيرادي بيفصل مبلغ التأمين تماماً عن الإيجار والأرباح. تقدر تسجّل استلام التأمين، وأي خصم صيانة أو متأخرات وقت الإخلاء، ورجوع الباقي للمستأجر من غير ما التأمين يغيّر حساب أرباحك الشهرية.',
      },
      {
        id: 'expenses-profit',
        category: 'deposits-reports',
        question: 'هل أقدر أسجّل مصاريف على العمارة كلها أو على شقة معينة؟',
        answer:
          'أيوه. أي مصروف (صيانة، كهرباء ومياه، نظافة، رسوم) تقدر تربطه بالعمارة كلها أو بشقة محددة مع رفع صورة الفاتورة، وبيتخصم تلقائياً في تقرير أرباح العقار وصافي الربح.',
      },
      {
        id: 'six-reports',
        category: 'deposits-reports',
        question: 'إيه هي التقارير الستة المتاحة وإزاي أصدّرها Excel؟',
        answer:
          'إيرادي بيدّيك 6 تقارير واضحة: (1) الإيجار المحصّل، (2) المبالغ المتبقية، (3) الإيجارات المتأخرة، (4) المصاريف، (5) أرباح كل عقار، و(6) صافي الربح الشهري. وتقدر تحمّلها بضغطة واحدة لملف Excel أو CSV بالعربي أو الإنجليزي.',
      },
      {
        id: 'free-trial',
        category: 'pricing-billing',
        featuredOnHome: true,
        question: 'كيف تعمل الفترة التجريبية المجانية وهل أحتاج إلى بطاقة بنكية؟',
        answer:
          `بمجرد إنشاء حسابك تحصل تلقائياً على تجربة مجانية كاملة لباقة Pro لمدة ${TRIAL_DAYS} يوماً بدون إدخال أي بطاقة بنكية. بعد انتهاء التجربة يمكنك الترقية للباقة المناسبة لحجم محفظتك أو الاستمرار مجاناً للأبد على الباقة المجانية (حتى 3 وحدات).`,
      },
      {
        id: 'payment-methods-paymob',
        category: 'pricing-billing',
        question: 'ما وسائل الدفع المتاحة للاشتراك في الباقات المدفوعة؟',
        answer:
          'تُسعّر جميع الباقات بالجنيه المصري (EGP) وتُسدّد بأمان عبر بوابة Paymob المرخصة باستخدام بطاقات فيزا وماستركارد وميزة، والمحافظ الإلكترونية (فودافون/أورنج/اتصالات كاش)، ومنافذ الدفع النقدي مثل فوري وأمان.',
      },
      {
        id: 'downgrade-data',
        category: 'pricing-billing',
        question: 'ماذا يحدث لبياناتي إذا انتهى الاشتراك المدفوع أو ألغيت التجديد؟',
        answer:
          'لا يتم حذف أي بيانات إطلاقاً. عند العودة للباقة المجانية تظل جميع عقودك ومدفوعاتك ومرفقاتك السابقة متاحة للاطلاع والتصدير، وتقتصر القيود فقط على إضافة وحدات جديدة تتجاوز حد الباقة المجانية.',
      },
      {
        id: 'data-security',
        category: 'security-data',
        question: 'كيف تحمي إيرادي بيانات عقاراتي وخصوصية مستأجريّ؟',
        answer:
          'تُعزل بيانات كل مالك في قاعدة البيانات بصلاحيات صارمة بحيث لا يطلع أي حساب على بيانات حساب آخر. وتُحفظ المرفقات (صور العقود والإيصالات) في مساحة تخزين سحابية مشفرة تُفتح بروابط مؤقتة محددة الصلاحية فقط، ولا تُخزّن أي بيانات بطاقات بنكية على خوادمنا.',
      },
      {
        id: 'data-export-delete',
        category: 'security-data',
        question: 'هل أستطيع تنزيل نسخة كاملة من بياناتي أو حذف حسابي نهائياً؟',
        answer:
          'نعم. من صفحة الإعدادات → البيانات والخصوصية، يمكنك تنزيل أرشيف ZIP شامل لجميع بياناتك وروابط مرفقاتك في أي وقت (حتى على الباقة المجانية)، كما يمكنك جدولة حذف حسابك نهائياً مع مهلة سماح 14 يوماً لإلغاء الطلب قبل التنفيذ.',
      },
    ],
  },
  en: {
    metaTitle: 'Frequently Asked Questions',
    metaDescription:
      'Clear answers on how Eirady works: rent schedules, partial FIFO payments, isolated security deposits, 6 financial reports, Paymob EGP pricing, and data security.',
    headerMeta: 'Help Center & FAQs',
    title: 'Everything you need to know about running your portfolio on Eirady',
    subtitle:
      'Search by keyword or filter by topic — from activating your first lease to exporting reports and managing billing.',
    searchPlaceholder: 'Search questions (e.g. deposit, partial payment, Paymob, export)…',
    searchLabel: 'Search frequently asked questions',
    clearSearchLabel: 'Clear search',
    resultsCountLabel: (count) =>
      count === 1 ? '1 matching question' : `${count} matching questions`,
    emptyTitle: 'No matching questions found',
    emptySubtitle:
      'Try a broader search term or contact our team directly — we respond within 1 business day.',
    emptyResetLabel: 'Show all questions',
    stillNeedHelpTitle: 'Still have a question?',
    stillNeedHelpSubtitle:
      'Message the Eirady team directly about your portfolio or request a walkthrough, or browse the complete User Guide.',
    contactCtaLabel: 'Contact Us',
    guideCtaLabel: 'Read User Guide',
    categories: [
      { id: 'all', label: 'All' },
      { id: 'getting-started', label: 'Getting Started' },
      { id: 'leases-payments', label: 'Leases & Payments' },
      { id: 'deposits-reports', label: 'Deposits & Reports' },
      { id: 'pricing-billing', label: 'Pricing & Billing' },
      { id: 'security-data', label: 'Security & Data' },
    ],
    items: [
      {
        id: 'what-is-eirady',
        category: 'getting-started',
        featuredOnHome: true,
        question: 'How is Eirady different from Excel spreadsheets or generic accounting apps?',
        answer:
          'Spreadsheets break as soon as a tenant sends a partial transfer or rent increases mid-year, while generic accounting tools are never designed around units and leases. Eirady links properties, units, tenants, and leases automatically: generating monthly schedules, allocating payments oldest-first, separating security deposits, and producing 6 instant reports with zero manual formulas.',
      },
      {
        id: 'setup-time',
        category: 'getting-started',
        question: 'How long does it take to set up my properties and first lease?',
        answer:
          'You can add your first building, bulk-create units with floor assignments, and activate your first lease in under 5 minutes. Eirady includes an interactive onboarding checklist plus full Arabic and English PDF handbooks.',
      },
      {
        id: 'arabic-english',
        category: 'getting-started',
        question: 'Does Eirady work in both Arabic and English?',
        answer:
          'Yes, natively. Switch anytime between Arabic (RTL) and English (LTR). Screens, receipts, and exported reports adapt cleanly to your selected language with tabular EGP formatting.',
      },
      {
        id: 'mobile-use',
        category: 'getting-started',
        question: 'Do I need a separate mobile app or does Eirady work in my browser?',
        answer:
          'Eirady is a responsive web app that works smoothly on phones, tablets, and desktops from any modern browser — including one-tap WhatsApp receipt sharing and printable A4 statements.',
      },
      {
        id: 'auto-schedules',
        category: 'leases-payments',
        featuredOnHome: true,
        question: 'How are monthly rent dates created when I activate a lease?',
        answer:
          'Once you activate a lease with start/end dates and a monthly rent amount, the unit automatically becomes Rented and Eirady sets up every monthly rent date across the lease, updating statuses daily (Upcoming, Due Today, Partially Paid, Late, Paid).',
      },
      {
        id: 'partial-payments',
        category: 'leases-payments',
        featuredOnHome: true,
        question: 'What happens when a tenant pays a partial amount or pays for multiple months?',
        answer:
          'Eirady can automatically pay the oldest unpaid month first, or let you choose specific months yourself. Partial payments mark the month as Partially Paid and track the exact balance left; extra money is saved as an Advance Balance for upcoming months.',
      },
      {
        id: 'rent-increase',
        category: 'leases-payments',
        question: 'Can I apply an annual rent increase without changing past months?',
        answer:
          'Yes. Updating the rent price applies only to upcoming unpaid months starting from the month you pick, leaving all past months and receipts untouched.',
      },
      {
        id: 'wrong-payment',
        category: 'leases-payments',
        question: 'How do I fix a payment or expense entered by mistake?',
        answer:
          'To keep your history accurate, Eirady never silently deletes payments. Instead, you click Cancel Payment with a short reason; the affected rent month automatically reopens so you can record the correct amount.',
      },
      {
        id: 'whatsapp-receipts',
        category: 'leases-payments',
        question: 'Can I share payment receipts on WhatsApp or print them?',
        answer:
          'Yes. Every recorded payment has a print-ready receipt page with one-click formatted WhatsApp sharing straight to the tenant’s phone number.',
      },
      {
        id: 'deposit-isolation',
        category: 'deposits-reports',
        featuredOnHome: true,
        question: 'How does Eirady track security deposits separately from rental income?',
        answer:
          'Security deposits are tracked completely separately for each lease. You can record receiving the deposit, any repair deductions, and move-out refunds without ever mixing them into your monthly rent or net profit.',
      },
      {
        id: 'expenses-profit',
        category: 'deposits-reports',
        question: 'Can I assign expenses to a whole building or to a specific unit?',
        answer:
          'Yes. Every expense (maintenance, repairs, utilities, cleaning, taxes) can be linked to the whole property or a specific unit with an attached receipt photo or PDF, automatically updating your profit by property and monthly net profit.',
      },
      {
        id: 'six-reports',
        category: 'deposits-reports',
        question: 'Which reports are included and what formats can I export?',
        answer:
          'Eirady provides 6 clear reports: Rent Collected, Unpaid Balances, Late Rent, Expenses, Profit by Property, and Monthly Net Profit — exportable in one click to Arabic or English CSV and Excel.',
      },
      {
        id: 'free-trial',
        category: 'pricing-billing',
        featuredOnHome: true,
        question: 'How does the free trial work, and do I need a credit card?',
        answer:
          `Every new account starts with a full ${TRIAL_DAYS}-day Pro trial with no credit card required. After the trial, you can subscribe to the plan that fits your unit count or stay free forever on up to 3 units.`,
      },
      {
        id: 'payment-methods-paymob',
        category: 'pricing-billing',
        question: 'What payment methods are supported for paid subscriptions?',
        answer:
          'All paid plans are priced in EGP and processed securely via Paymob Egypt using Visa, Mastercard, Meeza cards, mobile wallets (Vodafone/Orange/Etisalat Cash), and Fawry/Aman kiosks.',
      },
      {
        id: 'downgrade-data',
        category: 'pricing-billing',
        question: 'What happens to my records if my paid subscription expires or I cancel?',
        answer:
          'Nothing is ever deleted. When an account moves back to the Free tier, all historical leases, payments, receipts, and attachments remain readable and exportable; limits only apply to adding new units beyond the Free cap.',
      },
      {
        id: 'data-security',
        category: 'security-data',
        question: 'How does Eirady protect my portfolio and tenant data?',
        answer:
          'Every landlord account is strictly isolated at the database query layer. Uploaded contracts and transfer screenshots live in encrypted object storage served exclusively via short-lived signed URLs, and full card details are never stored on our servers.',
      },
      {
        id: 'data-export-delete',
        category: 'security-data',
        question: 'Can I export all my data or delete my account permanently?',
        answer:
          'Yes. From Settings → Data & Privacy, you can download a full ZIP archive of all records and attachment links anytime (even on the Free plan), or schedule permanent account deletion with a 14-day cancellation grace window.',
      },
    ],
  },
};
