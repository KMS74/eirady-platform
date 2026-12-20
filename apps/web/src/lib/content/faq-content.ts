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
        question: 'كيف يتم إنشاء جداول الاستحقاق الشهرية عند تفعيل العقد؟',
        answer:
          'بمجرد تفعيل عقد إيجار بتاريخ بداية ونهاية وقيمة إيجار شهري، تتحول حالة الوحدة تلقائياً إلى "مشغولة" ويقوم النظام بتوليد جميع أقساط الإيجار المستحقة طوال مدة العقد، ثم يحدّث حالتها يومياً (قادم، مستحق، مدفوع جزئياً، متأخر، مدفوع).',
      },
      {
        id: 'partial-payments',
        category: 'leases-payments',
        featuredOnHome: true,
        question: 'ماذا يحدث إذا دفع المستأجر مبلغاً جزئياً أو أكثر من قسط واحد؟',
        answer:
          'عند تسجيل دفعة، يدعم إيرادي التوزيع التلقائي على الأقساط الأقدم أولاً (FIFO) أو التوزيع اليدوي حسب اختيارك. إذا دفع المستأجر أقل من القسط يصبح القسط "مدفوع جزئياً" مع متابعة المتبقي تلقائياً، وإذا دفع أكثر يُحفظ الفائض كـ "رصيد غير مخصص" جاهز لتغطية الأقساط القادمة.',
      },
      {
        id: 'rent-increase',
        category: 'leases-payments',
        question: 'هل يمكنني تعديل قيمة الإيجار (الزيادة السنوية) دون إفساد الأشهر السابقة؟',
        answer:
          'نعم. ميزة تعديل الإيجار تطبّق القيمة الجديدة ابتداءً من الشهر الذي تحدده على الأقساط المستقبلية غير المسددة فقط، مع الحفاظ الكامل على دقة الأقساط والمدفوعات السابقة دون أي تغيير بأثر رجعي.',
      },
      {
        id: 'wrong-payment',
        category: 'leases-payments',
        question: 'كيف أصحح دفعة أو مصروفاً تم تسجيله بالخطأ؟',
        answer:
          'حفاظاً على الانضباط المحاسبي، لا يقوم إيرادي بالحذف الصامت للقيود المالية. بدلاً من ذلك تنفّذ عملية "عكس قيد" مع ذكر السبب؛ فيُسجّل قيد عكس موثّق ويعود القسط المرتبط مفتوحاً فوراً لتسجيل المبلغ الصحيح.',
      },
      {
        id: 'whatsapp-receipts',
        category: 'leases-payments',
        question: 'هل يمكن إرسال إيصال سداد للمستأجر على واتساب أو طباعته؟',
        answer:
          'نعم. لكل دفعة مسجّلة صفحة إيصال رسمي جاهزة للطباعة أو الحفظ كملف PDF، مع زر نسخ رسالة إيصال منسّقة أو مشاركتها مباشرة عبر واتساب برقم هاتف المستأجر.',
      },
      {
        id: 'deposit-isolation',
        category: 'deposits-reports',
        featuredOnHome: true,
        question: 'كيف يتعامل إيرادي مع مبلغ التأمين عند بداية ونهاية العقد؟',
        answer:
          'يفصل إيرادي مبلغ التأمين تماماً عن إيراد الإيجار في سجل أمانات مستقل لكل عقد. يمكنك تسجيل تحصيل التأمين، خصم تكلفة تلفيات أو صيانة عند الإخلاء، وردّ المتبقي للمستأجر، دون أن يرفع التأمين صافي أرباحك بشكل وهمي.',
      },
      {
        id: 'expenses-profit',
        category: 'deposits-reports',
        question: 'هل يمكن تسجيل مصروفات على العمارة بالكامل أو على وحدة محددة؟',
        answer:
          'نعم. عند تسجيل أي مصروف (صيانة، مرافق، نظافة، ضرائب أو رسوم) يمكنك ربطه بالعقار بالكامل أو بوحدة محددة مع إرفاق صورة الفاتورة أو ملف PDF، ليُخصم تلقائياً في تقرير ربحية العقار وصافي التدفق النقدي.',
      },
      {
        id: 'six-reports',
        category: 'deposits-reports',
        question: 'ما هي التقارير المالية الستة المتاحة وكيف أصدّرها؟',
        answer:
          'يوفر إيرادي 6 تقارير مالية: (1) تحصيل الإيجار، (2) الأرصدة المستحقة، (3) المتأخرات، (4) المصروفات، (5) ربحية كل عقار، و(6) التدفق النقدي الشهري. ويمكن تصدير التقارير بضغطة زر إلى CSV و Excel باللغتين العربية والإنجليزية.',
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
        question: 'How are monthly rent schedules generated when I activate a lease?',
        answer:
          'Once you activate a lease with start/end dates and a monthly rent amount, the unit automatically switches to Occupied and Eirady generates every monthly receivable across the contract term, updating statuses daily (Upcoming, Due, Partially Paid, Overdue, Paid).',
      },
      {
        id: 'partial-payments',
        category: 'leases-payments',
        featuredOnHome: true,
        question: 'What happens when a tenant pays a partial amount or pays for multiple months?',
        answer:
          'Eirady supports automatic oldest-first (FIFO) allocation or manual schedule picking. Partial transfers mark the period Partially Paid and keep tracking the exact remainder; overpayments are saved as Unallocated Credit ready to cover future schedules.',
      },
      {
        id: 'rent-increase',
        category: 'leases-payments',
        question: 'Can I apply an annual rent increase without changing past months?',
        answer:
          'Yes. The rent amendment flow updates only future unpaid schedules starting from the effective period you pick, keeping all historical invoices and receipts completely untouched.',
      },
      {
        id: 'wrong-payment',
        category: 'leases-payments',
        question: 'How do I correct a payment or expense entered by mistake?',
        answer:
          'To protect accounting integrity, Eirady never silently deletes posted financial entries. Instead, you trigger a documented reversal with a reason; the linked rent schedule automatically reopens so you can record the corrected figure.',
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
          'Security deposits live in an isolated liability vault per lease. You can log collection, maintenance deductions, and move-out refunds without ever inflating your monthly rent collection or net profit figures.',
      },
      {
        id: 'expenses-profit',
        category: 'deposits-reports',
        question: 'Can I assign expenses to a whole building or to a specific unit?',
        answer:
          'Yes. Every operating expense (maintenance, repairs, utilities, cleaning, taxes) can be tagged to the whole property or a specific unit with an attached invoice image or PDF, automatically feeding property profitability and net cash flow.',
      },
      {
        id: 'six-reports',
        category: 'deposits-reports',
        question: 'Which financial reports are included and what formats can I export?',
        answer:
          'Eirady provides 6 live reports: Rent Collection, Outstanding Balances, Overdue Rent, Expenses, Property Profitability, and Monthly Cash Flow — exportable in one click to Arabic or English CSV and Excel.',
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
