import { TRIAL_DAYS, type SupportedLocale } from '@pms/shared';

export interface AboutPrinciple {
  id: 'audit' | 'deposits' | 'ownership' | 'egypt';
  title: string;
  description: string;
  proof: string;
}

export interface AboutCopy {
  metaTitle: string;
  metaDescription: string;
  headerMeta: string;
  title: string;
  subtitle: string;
  storyTitle: string;
  storyLead: string;
  storyParagraphs: readonly string[];
  stats: readonly {
    value: string;
    label: string;
    detail: string;
  }[];
  principlesTitle: string;
  principlesSubtitle: string;
  principles: readonly AboutPrinciple[];
  whoWeServeTitle: string;
  whoWeServeSubtitle: string;
  audiences: readonly {
    range: string;
    title: string;
    description: string;
  }[];
  ctaTitle: string;
  ctaSubtitle: string;
  ctaPrimaryGuest: string;
  ctaPrimaryAuth: string;
  ctaSecondaryContact: string;
}

export const ABOUT_CONTENT: Record<SupportedLocale, AboutCopy> = {
  ar: {
    metaTitle: 'عن إيرادي — القصة والمبادئ المحاسبية',
    metaDescription:
      'تعرّف على قصة إيرادي ولماذا بنينا منصة عربية لإدارة الأملاك الإيجارية في مصر بمنهج مالي ومحاسبي صارم.',
    headerMeta: 'عن منصة إيرادي',
    title: 'منصة مالية صُمّمت لواقع ملاك العقارات في مصر',
    subtitle:
      'أطلقنا إيرادي لسد الفجوة بين الدفاتر الورقية ورسائل واتساب المبعثرة من جهة، وبين برامج المحاسبة المعقدة التي لم تُصمم أصلاً لإيجارات العقارات في مصر من جهة أخرى.',
    storyTitle: 'لماذا بنينا إيرادي؟',
    storyLead:
      'معظم الملاك لا يعانون من قلة المستأجرين، بل من ضياع الرؤية المالية الحقيقية كل شهر.',
    storyParagraphs: [
      'سواء كنت تمتلك ثلاث شقق سكنية أو تدير عمارة عائلية أو محفظة مكاتب ومحلات تجارية، تتكرر نفس الأسئلة كل شهر: من سدّد بالكامل؟ من دفع جزءاً من الإيجار وتبقي عليه فرق؟ كم تبقى في عهدة التأمين؟ وكم هو صافي الدخل الفعلي بعد الصيانة والمرافق؟',
      'ملفات Excel تنكسر مع أول دفعة جزئية أو تعديل إيجار سنوي، وتطبيقات العقارات العالمية لا تفهم السياق المحلي — من العملة بالجنيه المصري والتحويلات عبر إنستاباي وحتى العقود العربية وإيصالات واتساب.',
      'صُمّمت إيرادي لتعمل كدفتر مالي منضبط يولّد جداول الاستحقاق تلقائياً، يوزع الدفعات بذكاء على الأقدم أولاً، يفصل مبالغ التأمين في سجل مستقل، ويمنحك 6 تقارير مالية فورية جاهزة لك أو لمحاسبك.',
    ],
    stats: [
      {
        value: '6',
        label: 'تقارير مالية فورية',
        detail: 'التحصيل، الأرصدة، المتأخرات، المصروفات، ربحية العقار، والتدفق النقدي الشهري.',
      },
      {
        value: '100%',
        label: 'فصل كامل للتأمين',
        detail: 'سجل أمانات مستقل (تحصيل، خصم، رد) لا يختلط أبداً بإيراد الإيجار.',
      },
      {
        value: `${TRIAL_DAYS}`,
        label: 'يوماً تجربة Pro مجانية',
        detail: 'تجربة كاملة لجميع المزايا والتقارير بدون بطاقة بنكية، وباقة مجانية دائمة حتى 3 وحدات.',
      },
      {
        value: 'EGP',
        label: 'مبنية للسوق المصري',
        detail: 'عربية أولاً بتوقيت القاهرة، إنستاباي، كاش، تحويل بنكي، وفوترة عبر Paymob.',
      },
    ],
    principlesTitle: 'أربعة مبادئ محاسبية لا نتنازل عنها',
    principlesSubtitle:
      'كل شاشة في إيرادي مبنية على قواعد دفترية واضحة تحمي أرقامك من الأخطاء الصامتة.',
    principles: [
      {
        id: 'audit',
        title: 'لا حذف صامت للسجلات المالية',
        description:
          'المدفوعات والمصروفات المسجلة لا تُمسح فجأة. أي تصحيح يتم عبر قيد عكس موثّق بالسبب والتاريخ يعيد القسط مفتوحاً تلقائياً.',
        proof: 'سجل مراجعة كامل وتاريخ تعديلات لكل قسط إيجار',
      },
      {
        id: 'deposits',
        title: 'أمانات التأمين ليست إيراداً',
        description:
          'مبلغ التأمين أمانة للمستأجر حتى نهاية العقد. تحفظه إيرادي في خزنة مستقلة مع تتبع دقيق للتحصيل أو الخصم للصيانة أو الرد الكامل.',
        proof: 'صافي الربح يعكس الإيجار والمصروفات الفعلية فقط',
      },
      {
        id: 'ownership',
        title: 'بياناتك ملكك في كل وقت',
        description:
          'تستطيع تنزيل نسخة كاملة من جميع عقاراتك وعقودك ومدفوعاتك ومرفقاتك في ملف ZIP واحد في أي لحظة — حتى على الباقة المجانية.',
        proof: 'تصدير CSV وملفات مرفقات بدون قيود احتكار',
      },
      {
        id: 'egypt',
        title: 'مصممة بالعربية ولواقع مصر',
        description:
          'واجهة عربية وإنجليزية كاملة، ترقيم واضح للأرقام، طرق دفع محلية، وتقارير مصممة لمشاركة الملاك الشركاء أو المحاسبين في مصر.',
        proof: 'دعم ثنائي اللغة (العربية والإنجليزية) في الشاشات والتقارير',
      },
    ],
    whoWeServeTitle: 'لمن صُمّمت إيرادي؟',
    whoWeServeSubtitle:
      'من المالك الفردي الذي يريد راحة البال إلى مكاتب إدارة الأملاك التي تدير عشرات الوحدات.',
    audiences: [
      {
        range: '1 – 3 وحدات',
        title: 'المالك الفردي',
        description:
          'ابدأ مجاناً للأبد لتنظيم شققك ومواعيد الزيادة السنوية والتأمين دون الاعتماد على الذاكرة أو الدفاتر.',
      },
      {
        range: '4 – 15 وحدة',
        title: 'ملاك العمارات والعائلات',
        description:
          'تابع تحصيل كل طابق وكل شقة بوضوح، وصدّر كشف حساب شهري جاهز للمشاركة مع الشركاء أو الورثة.',
      },
      {
        range: '16 – 200+ وحدة',
        title: 'المحافظ النشطة ومديرو الأملاك',
        description:
          'رؤية صباحية فورية للمتأخرات، إيصالات احترافية باسم مكتبك، وأرشيف عقود ومرفقات محمي ومفهرس.',
      },
    ],
    ctaTitle: 'هل لديك سؤال عن ملائمة إيرادي لمحفظتك؟',
    ctaSubtitle:
      'تواصل معنا مباشرة وسنساعدك في تنظيم هيكل عقاراتك، أو افتح حسابك الآن وابدأ تجربتك المجانية فوراً.',
    ctaPrimaryGuest: `ابدأ تجربة ${TRIAL_DAYS} يوماً مجاناً`,
    ctaPrimaryAuth: 'افتح لوحة التحكم',
    ctaSecondaryContact: 'تواصل مع فريق إيرادي',
  },
  en: {
    metaTitle: 'About Eirady — Story & Accounting Principles',
    metaDescription:
      'Learn why we built Eirady: a financial-first, Arabic & English rental property management platform designed for landlords in Egypt.',
    headerMeta: 'About Eirady',
    title: 'Financial-first software built for rental landlords in Egypt',
    subtitle:
      'We built Eirady to bridge the gap between fragile spreadsheets and WhatsApp screenshots on one side, and bloated accounting suites never designed for rental portfolios on the other.',
    storyTitle: 'Why we built Eirady',
    storyLead:
      'Most landlords do not suffer from empty units — they suffer from blurry monthly numbers.',
    storyParagraphs: [
      'Whether you own three apartments, manage a family residential building, or oversee a mixed commercial portfolio, the same questions resurface every month: who paid in full, who left a partial remainder, how much security deposit is still held in trust, and what is the real net profit after maintenance?',
      'Spreadsheets break on the first partial transfer or mid-lease rent increase, while global property apps ignore Egyptian workflows — EGP pricing, Cairo timezone, InstaPay transfers, Arabic-first receipts, and Paymob billing.',
      'Eirady works as a disciplined rental ledger: it generates monthly schedules automatically, allocates partial payments oldest-first, isolates security deposits in a separate vault, and produces six instant financial reports ready for you or your accountant.',
    ],
    stats: [
      {
        value: '6',
        label: 'Live financial reports',
        detail: 'Rent collection, balances, overdue arrears, expenses, profitability, and monthly cash flow.',
      },
      {
        value: '100%',
        label: 'Isolated deposit vault',
        detail: 'Security deposits (collection, deduction, refund) never distort rental revenue.',
      },
      {
        value: `${TRIAL_DAYS}`,
        label: 'Days free Pro trial',
        detail: 'Full access with no credit card required, plus a free-forever tier for up to 3 units.',
      },
      {
        value: 'EGP',
        label: 'Built for Egypt',
        detail: 'Native Arabic RTL & English LTR, Cairo time, InstaPay/Cash/Bank logs, and Paymob billing.',
      },
    ],
    principlesTitle: 'Four accounting principles we never compromise',
    principlesSubtitle:
      'Every workflow in Eirady follows strict ledger discipline so your numbers stay trustworthy over years of leases.',
    principles: [
      {
        id: 'audit',
        title: 'No silent deletions of financial records',
        description:
          'Posted payments and expenses are never wiped away silently. Corrections create a linked reversal with a reason and timestamp, automatically restoring open schedule balances.',
        proof: 'Full per-schedule audit history and reversible entries',
      },
      {
        id: 'deposits',
        title: 'Security deposits are liabilities, not income',
        description:
          'Deposits belong to the tenant until move-out. Eirady tracks collections, maintenance deductions, and refunds in an isolated vault separate from rent cash flow.',
        proof: 'Net profit reflects real rent and operating expenses only',
      },
      {
        id: 'ownership',
        title: 'Your portfolio data always stays yours',
        description:
          'Download a complete ZIP archive of your properties, leases, payments, expenses, and attachment links anytime — even on the Free plan.',
        proof: 'Zero vendor lock-in with instant CSV & ZIP export',
      },
      {
        id: 'egypt',
        title: 'Local-first for Egyptian landlords',
        description:
          'Bilingual Arabic and English UI, crisp tabular EGP formatting, local payment methods, and statements ready to share with co-owners or accountants.',
        proof: 'Full RTL/LTR parity across screens, receipts, and exports',
      },
    ],
    whoWeServeTitle: 'Who Eirady is built for',
    whoWeServeSubtitle:
      'Designed to stay simple for individual apartment owners while scaling cleanly to multi-building portfolios.',
    audiences: [
      {
        range: '1 – 3 units',
        title: 'Individual apartment owners',
        description:
          'Stay free forever to organize tenants, annual rent increases, and security deposits without paper notebooks.',
      },
      {
        range: '4 – 15 units',
        title: 'Family buildings & growing landlords',
        description:
          'Track every floor and unit clearly, and export monthly statements ready for family co-owners or accountants.',
      },
      {
        range: '16 – 200+ units',
        title: 'Active portfolios & property managers',
        description:
          'Get morning arrears visibility, branded printable receipts, and an immutable audit log across every collection.',
      },
    ],
    ctaTitle: 'Want to check how Eirady fits your portfolio?',
    ctaSubtitle:
      'Reach out directly and we will walk through your setup, or open your account and start your free 14-day trial immediately.',
    ctaPrimaryGuest: `Start ${TRIAL_DAYS}-day free trial`,
    ctaPrimaryAuth: 'Open Dashboard',
    ctaSecondaryContact: 'Contact the Eirady team',
  },
};
