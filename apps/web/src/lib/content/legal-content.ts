import type { SupportedLocale } from '@eirady/shared';

export interface LegalSection {
  heading: string;
  paragraphs: readonly string[];
}

export interface LegalDocumentCopy {
  title: string;
  subtitle: string;
  lastUpdated: string;
  reviewNotice: string;
  sections: readonly LegalSection[];
}

export type LegalDocSlug = 'terms' | 'privacy' | 'refund';

export const LEGAL_CONTENT: Record<
  SupportedLocale,
  Record<LegalDocSlug, LegalDocumentCopy>
> = {
  ar: {
    terms: {
      title: 'شروط الاستخدام',
      subtitle: 'القواعد المنظمة لاستخدام منصة إيرادي لإدارة الأملاك الإيجارية.',
      lastUpdated: 'آخر تحديث: ديسمبر 2026',
      reviewNotice:
        'تنويه: هذه الوثيقة تمثل الشروط التشغيلية القياسية لمنصة إيرادي لمتطلبات التعاقد الإلكتروني وبوابات الدفع في مصر.',
      sections: [
        {
          heading: '1. نطاق الخدمة',
          paragraphs: [
            'توفر منصة إيرادي (Eirady) نظاماً سحابياً لإدارة العقارات والوحدات وعقود الإيجار وجداول الاستحقاق والمصروفات والتقارير المالية لملاك العقارات ومديري الأملاك.',
            'تُقدم المنصة كأداة تنظيمية ومحاسبية مساعدة، ولا تُعد بديلاً عن الاستشارات القانونية أو الضريبية المعتمدة.',
          ],
        },
        {
          heading: '2. الحسابات ومسؤولية المستخدم',
          paragraphs: [
            'يلتزم المشترك بتقديم بيانات صحيحة عند التسجيل والحفاظ على سرية بيانات الدخول الخاصة بحسابه.',
            'المستخدم هو المالك الوحيد لكافة البيانات والعقود والمرفقات التي يرفعها على حسابه، ويتحمل مسؤولية صحة الأرقام المسجلة.',
          ],
        },
        {
          heading: '3. الباقات والاشتراكات والفوترة',
          paragraphs: [
            'تُمنح الحسابات الجديدة فترة تجريبية مجانية لمدة 14 يوماً على الباقة الاحترافية دون الحاجة لإدخال بطاقة بنكية.',
            'تُسعّر الباقات المدفوعة بالجنيه المصري (EGP) وتُسدّد مقدماً بنظام شهري أو سنوي عبر بوابة الدفع المعتمدة (Paymob).',
            'عند انتهاء الاشتراك دون تجديد، يتحول الحساب إلى حدود الباقة المجانية مع بقاء كافة السجلات المالية السابقة متاحة للاطلاع دون حذف.',
          ],
        },
        {
          heading: '4. الاستخدام المقبول وحدود الخدمة',
          paragraphs: [
            'يُحظر استخدام المنصة في أي نشاط يخالف القوانين المصرية السارية، أو محاولة الوصول غير المصرح به إلى بيانات مشتركين آخرين.',
            'تخضع كل باقة لحدود الاستخدام الموضحة في صفحة الأسعار (عدد الوحدات النشطة، العقارات، ومساحة التخزين).',
          ],
        },
      ],
    },
    privacy: {
      title: 'سياسة الخصوصية',
      subtitle: 'كيف نحمي بياناتك العقارية والمالية وخصوصية مستأجريك.',
      lastUpdated: 'آخر تحديث: ديسمبر 2026',
      reviewNotice:
        'نلتزم بحماية سرية بياناتك المالية وعدم مشاركتها أو بيعها لأي طرف ثالث لأغراض إعلانية.',
      sections: [
        {
          heading: '1. البيانات التي نجمعها',
          paragraphs: [
            'بيانات الحساب: الاسم، البريد الإلكتروني، رقم الهاتف، واسم المكتب أو النشاط الاختياري.',
            'بيانات المحفظة الإيجارية: تفاصيل العقارات والوحدات والمستأجرين والعقود والمدفوعات والمصروفات والمرفقات التي تدخلها بنفسك.',
          ],
        },
        {
          heading: '2. أمان المدفوعات الإلكترونية',
          paragraphs: [
            'تتم معالجة مدفوعات الاشتراك بالكامل عبر بوابة Paymob المرخصة والمتوافقة مع معايير أمان بيانات بطاقات الدفع (PCI-DSS).',
            'لا تقوم منصة إيرادي بتخزين أرقام البطاقات البنكية الكاملة أو رموز الأمان (CVV) على خوادمها.',
          ],
        },
        {
          heading: '3. عزل البيانات وحمايتها',
          paragraphs: [
            'تُعزل بيانات كل مالك في قاعدة البيانات بصلاحيات صارمة بحيث لا يمكن لأي مستخدم آخر الاطلاع عليها.',
            'تُحفظ المرفقات (صور العقود وإيصالات التحويل) في مساحة تخزين مشفرة بروابط مؤقتة محددة الصلاحية.',
          ],
        },
        {
          heading: '4. حقوقك في البيانات',
          paragraphs: [
            'يمكنك في أي وقت تنزيل نسخة كاملة من جميع بياناتك (ملف ZIP يحتوي على ملفات CSV وروابط المرفقات) من صفحة الإعدادات → البيانات والخصوصية حتى على الباقة المجانية. كما يمكنك جدولة حذف حسابك نهائياً بمهلة سماح 14 يوماً يمكنك خلالها إلغاء الطلب، وبعد انتهاء المهلة تُحذف جميع العقارات والعقود والمدفوعات والمرفقات مع الاحتفاظ بسجلات الفواتير الضريبية مجهولة الهوية وفقاً للقانون المصري.',
          ],
        },
      ],
    },
    refund: {
      title: 'سياسة الإلغاء والاسترداد',
      subtitle: 'قواعد واضحة وعادلة لإلغاء الاشتراكات وطلبات استرداد الرسوم.',
      lastUpdated: 'آخر تحديث: ديسمبر 2026',
      reviewNotice:
        'تُطبق هذه السياسة على كافة الاشتراكات المدفوعة بالجنيه المصري عبر المنصة.',
      sections: [
        {
          heading: '1. التجربة المجانية قبل الدفع',
          paragraphs: [
            'تتيح إيرادي فترة تجريبية مجانية كاملة لمدة 14 يوماً على الباقة الاحترافية لتجربة جميع المزايا والتقارير قبل اتخاذ قرار الدفع.',
          ],
        },
        {
          heading: '2. إلغاء الاشتراك',
          paragraphs: [
            'يمكنك إلغاء اشتراكك في أي وقت من تبويب الفوترة داخل الإعدادات. يظل حسابك متمتعاً بكامل مزايا الباقة المدفوعة حتى نهاية الفترة المسددة، ولن يتم فرض أي رسوم لاحقة.',
          ],
        },
        {
          heading: '3. شروط استرداد المبالغ المدفوعة',
          paragraphs: [
            'في حال وجود خطأ تقني في الخصم المكرر لنفس الفاتورة، يتم رد المبلغ المكرر بالكامل بنسبة 100% إلى نفس وسيلة الدفع الأصلية.',
            'لطلبات الاسترداد خلال أول 7 أيام من أول اشتراك مدفوع (في حال عدم الاستخدام الفعلي لتصدير التقارير أو تجاوز حدود الباقة المجانية)، يرجى التواصل مع الدعم مع رقم الفاتورة لمراجعة الطلب ورد المبلغ خلال 7 إلى 14 يوم عمل حسب البنك المصدر.',
          ],
        },
      ],
    },
  },
  en: {
    terms: {
      title: 'Terms of Service',
      subtitle: 'Rules and terms governing your use of the Eirady property management platform.',
      lastUpdated: 'Last updated: December 2026',
      reviewNotice:
        'Notice: These standard SaaS operating terms govern electronic subscriptions and payment gateway transactions in Egypt.',
      sections: [
        {
          heading: '1. Scope of Service',
          paragraphs: [
            'Eirady provides cloud software for managing rental properties, units, tenants, leases, rent schedules, payment allocations, expenses, and financial reports.',
            'The platform is an accounting and operational management tool and does not constitute legal or certified tax advice.',
          ],
        },
        {
          heading: '2. Account Ownership & Accuracy',
          paragraphs: [
            'You are responsible for maintaining the confidentiality of your account credentials and for the accuracy of the lease and payment records you enter.',
            'You retain full ownership of all portfolio data, contracts, and receipt attachments uploaded to your workspace.',
          ],
        },
        {
          heading: '3. Subscriptions, Trials & Downgrades',
          paragraphs: [
            'New accounts receive a 14-day complimentary Pro trial with no payment card required.',
            'Paid plans are priced in Egyptian Pounds (EGP) and billed in advance on a monthly or annual cycle via Paymob.',
            'If a trial or paid period ends without renewal, the account moves to the Free tier limits while preserving read access to all existing financial records.',
          ],
        },
        {
          heading: '4. Acceptable Use',
          paragraphs: [
            'You agree not to misuse the service, violate applicable Egyptian laws, or attempt unauthorized access to other subscribers’ accounts.',
          ],
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'How we safeguard your landlord ledger, tenant records, and attachments.',
      lastUpdated: 'Last updated: December 2026',
      reviewNotice:
        'We never sell or share your portfolio or tenant data with third-party advertisers.',
      sections: [
        {
          heading: '1. Information We Collect',
          paragraphs: [
            'Account profile details: name, email address, phone number, and optional business name for receipt branding.',
            'Portfolio ledger records: properties, units, tenants, leases, payments, expenses, and uploaded document attachments.',
          ],
        },
        {
          heading: '2. Payment Card Security',
          paragraphs: [
            'All subscription payments are processed directly by Paymob Egypt over PCI-DSS compliant checkout sessions.',
            'Eirady never stores full card numbers, PINs, or CVV codes on its servers.',
          ],
        },
        {
          heading: '3. Multi-Tenant Isolation & Storage',
          paragraphs: [
            'Every record is strictly scoped to its owner account at both the application and database constraint layers.',
            'Contract and receipt files are stored privately and served only via short-lived signed URLs.',
          ],
        },
        {
          heading: '4. Data Export & Deletion',
          paragraphs: [
            'You may download a complete ZIP export of all your records (CSVs and attachment links) anytime from Settings → Data & Privacy on any plan, including Free. You may also schedule permanent account deletion with a 14-day grace period during which you can cancel. After 14 days, all properties, leases, payments, and attachments are permanently erased, while issued billing invoices are anonymized for statutory tax retention.',
          ],
        },
      ],
    },
    refund: {
      title: 'Cancellation & Refund Policy',
      subtitle: 'Clear, transparent policies for canceling plans and requesting refunds.',
      lastUpdated: 'Last updated: December 2026',
      reviewNotice:
        'Applies to all EGP subscription purchases processed on Eirady.',
      sections: [
        {
          heading: '1. Risk-Free 14-Day Trial',
          paragraphs: [
            'Every new account starts with a 14-day Pro trial with no card required so you can evaluate Eirady before paying.',
          ],
        },
        {
          heading: '2. Canceling a Subscription',
          paragraphs: [
            'You can cancel anytime from Settings → Billing. Your paid features remain active through the end of your current paid billing period, with no further charges.',
          ],
        },
        {
          heading: '3. Refund Eligibility',
          paragraphs: [
            'Accidental duplicate charges for the same invoice are refunded 100% to the original payment method.',
            'First-time paid subscribers may request a refund within 7 days of initial purchase if paid tier exports or above-Free unit limits have not been utilized. Approved refunds settle within 7–14 business days depending on your issuing bank or wallet provider.',
          ],
        },
      ],
    },
  },
};
