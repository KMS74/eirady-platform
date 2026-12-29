import {
  ContactInquiryTopic,
  ContactPortfolioSize,
  type SupportedLocale,
} from '@eirady/shared';

export interface ContactPageCopy {
  metaTitle: string;
  metaDescription: string;
  headerMeta: string;
  title: string;
  subtitle: string;
  formTitle: string;
  formSubtitle: string;
  fields: {
    fullName: string;
    fullNamePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    optionalTag: string;
    topic: string;
    topicPlaceholder: string;
    portfolioSize: string;
    portfolioSizePlaceholder: string;
    subject: string;
    subjectPlaceholder: string;
    message: string;
    messagePlaceholder: string;
  };
  topics: Record<ContactInquiryTopic, string>;
  portfolioSizes: Record<ContactPortfolioSize, string>;
  submitLabel: string;
  submittingLabel: string;
  privacyNote: string;
  rateLimitError: string;
  genericError: string;
  success: {
    title: string;
    subtitle: string;
    referenceLabel: string;
    emailCopyNote: string;
    sendAnotherLabel: string;
    browseFaqLabel: string;
  };
  sidebar: {
    responseTitle: string;
    responseValue: string;
    responseDetail: string;
    channelsTitle: string;
    emailChannelLabel: string;
    whatsappChannelLabel: string;
    whatsappCta: string;
    selfServiceTitle: string;
    faqLinkTitle: string;
    faqLinkDesc: string;
    guideLinkTitle: string;
    guideLinkDesc: string;
    pricingLinkTitle: string;
    pricingLinkDesc: string;
  };
}

export const CONTACT_CONTENT: Record<SupportedLocale, ContactPageCopy> = {
  ar: {
    metaTitle: 'تواصل معنا',
    metaDescription:
      'تواصل مع فريق إيرادي للاستفسار عن الباقات، طلب جولة توضيحية لمحفظتك العقارية، تمديد الفترة التجريبية، أو الدعم الفني.',
    headerMeta: 'تواصل مع فريق إيرادي',
    title: 'يسعدنا سماعك ومساعدتك في تنظيم محفظتك العقارية',
    subtitle:
      'أرسل لنا سؤالك أو تفاصيل عقاراتك وسيتواصل معك فريقنا خلال يوم عمل واحد بتوقيت القاهرة، مع نسخة تأكيد فورية برقم متابعة على بريدك الإلكتروني.',
    formTitle: 'أرسل رسالتك مباشرة',
    formSubtitle:
      'كلما أوضحت تفاصيل محفظتك أو استفسارك، استطعنا تقديم إجابة أدق وأسرع.',
    fields: {
      fullName: 'الاسم الكامل',
      fullNamePlaceholder: 'مثال: أحمد المنصور…',
      email: 'البريد الإلكتروني',
      emailPlaceholder: 'name@example.com…',
      phone: 'رقم الهاتف أو واتساب',
      phonePlaceholder: '+20 100 123 4567…',
      optionalTag: 'اختياري',
      topic: 'موضوع التواصل',
      topicPlaceholder: 'اختر نوع الاستفسار…',
      portfolioSize: 'حجم المحفظة العقارية',
      portfolioSizePlaceholder: 'اختر عدد الوحدات التقريبي…',
      subject: 'عنوان الرسالة',
      subjectPlaceholder: 'مثال: استفسار عن إدارة 18 وحدة سكنية وتجارية…',
      message: 'تفاصيل الرسالة',
      messagePlaceholder:
        'اكتب استفسارك أو ما تحتاج مساعدتنا فيه بالتفصيل…',
    },
    topics: {
      GENERAL: 'استفسار عام',
      SALES_DEMO: 'طلب عرض توضيحي للمنصة',
      PILOT_EXTENSION: 'طلب تمديد الفترة التجريبية',
      BILLING_SUPPORT: 'الباقات والفوترة والاشتراكات',
      TECHNICAL_SUPPORT: 'دعم فني ومساعدة في الحساب',
      PARTNERSHIP: 'شراكة أو مكاتب إدارة أملاك',
    },
    portfolioSizes: {
      UNITS_1_3: '1 – 3 وحدات',
      UNITS_4_15: '4 – 15 وحدة',
      UNITS_16_50: '16 – 50 وحدة',
      UNITS_50_PLUS: 'أكثر من 50 وحدة',
    },
    submitLabel: 'إرسال الرسالة',
    submittingLabel: 'جارٍ الإرسال…',
    privacyNote:
      'نستخدم بياناتك للرد على استفسارك فقط ولا نشاركها مع أي طرف ثالث.',
    rateLimitError:
      'لقد أرسلت عدة رسائل خلال وقت قصير. يرجى الانتظار بضع دقائق ثم المحاولة مرة أخرى.',
    genericError:
      'تعذر إرسال الرسالة حالياً. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.',
    success: {
      title: 'تم استلام رسالتك بنجاح',
      subtitle:
        'شكراً لتواصلك مع فريق إيرادي. سنراجع رسالتك ونرد عليك خلال يوم عمل واحد بتوقيت القاهرة.',
      referenceLabel: 'رقم المتابعة',
      emailCopyNote:
        'أرسلنا رسالة تأكيد برقم المتابعة إلى بريدك الإلكتروني.',
      sendAnotherLabel: 'إرسال رسالة أخرى',
      browseFaqLabel: 'تصفح الأسئلة الشائعة',
    },
    sidebar: {
      responseTitle: 'متوسط وقت الرد',
      responseValue: 'خلال يوم عمل واحد',
      responseDetail: 'الأحد – الخميس، 9 صباحاً حتى 6 مساءً بتوقيت القاهرة (UTC+2).',
      channelsTitle: 'قنوات تواصل مباشرة',
      emailChannelLabel: 'البريد الإلكتروني للدعم',
      whatsappChannelLabel: 'تواصل عبر واتساب',
      whatsappCta: 'افتح محادثة واتساب',
      selfServiceTitle: 'إجابات سريعة قد تساعدك فوراً',
      faqLinkTitle: 'الأسئلة الشائعة',
      faqLinkDesc: 'إجابات فورية عن العقود والدفعات والتأمين والفوترة.',
      guideLinkTitle: 'دليل المستخدم الكامل',
      guideLinkDesc: 'شرح مصور خطوة بخطوة بالعربية والإنجليزية (PDF وويب).',
      pricingLinkTitle: 'الباقات والأسعار بالجنيه المصري',
      pricingLinkDesc: 'مقارنة تفصيلية بين الباقة المجانية والباقات المدفوعة.',
    },
  },
  en: {
    metaTitle: 'Contact Us',
    metaDescription:
      'Contact the Eirady team for product walkthroughs, portfolio onboarding, Early-Access Pilot extensions, billing questions, or technical support.',
    headerMeta: 'Contact Eirady',
    title: 'Talk to the team behind Eirady',
    subtitle:
      'Send us your question or portfolio details and we will respond within 1 business day (Cairo time), along with an instant confirmation receipt to your inbox.',
    formTitle: 'Send us a message',
    formSubtitle:
      'Share a bit of context so we can give you a concrete, helpful reply.',
    fields: {
      fullName: 'Full name',
      fullNamePlaceholder: 'e.g. Ahmed El-Mansour…',
      email: 'Email address',
      emailPlaceholder: 'name@example.com…',
      phone: 'Phone or WhatsApp',
      phonePlaceholder: '+20 100 123 4567…',
      optionalTag: 'Optional',
      topic: 'Inquiry topic',
      topicPlaceholder: 'Select a topic…',
      portfolioSize: 'Portfolio size',
      portfolioSizePlaceholder: 'Approximate number of units…',
      subject: 'Subject',
      subjectPlaceholder: 'e.g. Managing 18 residential & commercial units…',
      message: 'Message',
      messagePlaceholder: 'Tell us what you need help with or ask your question…',
    },
    topics: {
      GENERAL: 'General Inquiry',
      SALES_DEMO: 'Product Walkthrough / Demo',
      PILOT_EXTENSION: 'Early-Access Pilot Extension',
      BILLING_SUPPORT: 'Plans, Billing & Subscriptions',
      TECHNICAL_SUPPORT: 'Technical & Account Support',
      PARTNERSHIP: 'Partnership / Property Agency',
    },
    portfolioSizes: {
      UNITS_1_3: '1–3 units',
      UNITS_4_15: '4–15 units',
      UNITS_16_50: '16–50 units',
      UNITS_50_PLUS: '50+ units',
    },
    submitLabel: 'Send message',
    submittingLabel: 'Sending…',
    privacyNote:
      'We only use your contact details to reply to your inquiry — never shared with third parties.',
    rateLimitError:
      'You have sent several messages in a short time. Please wait a few minutes before trying again.',
    genericError:
      'Could not send your message right now. Please check your connection and try again.',
    success: {
      title: 'Message received',
      subtitle:
        'Thank you for contacting Eirady. Our team will review your note and reply within 1 business day (Cairo time).',
      referenceLabel: 'Reference ID',
      emailCopyNote:
        'A confirmation receipt with your reference ID has been sent to your email.',
      sendAnotherLabel: 'Send another message',
      browseFaqLabel: 'Browse FAQs',
    },
    sidebar: {
      responseTitle: 'Typical response time',
      responseValue: 'Within 1 business day',
      responseDetail: 'Sunday – Thursday, 9:00 AM – 6:00 PM Cairo time (UTC+2).',
      channelsTitle: 'Direct channels',
      emailChannelLabel: 'Support email',
      whatsappChannelLabel: 'WhatsApp support',
      whatsappCta: 'Start WhatsApp chat',
      selfServiceTitle: 'Instant self-service resources',
      faqLinkTitle: 'Frequently Asked Questions',
      faqLinkDesc: 'Quick answers on leases, FIFO splits, deposits, and Paymob.',
      guideLinkTitle: 'Complete User Guide',
      guideLinkDesc: 'Step-by-step handbook in Arabic & English (web + PDF).',
      pricingLinkTitle: 'Plans & Pricing in EGP',
      pricingLinkDesc: 'Side-by-side comparison of Free, Starter, Pro & Business.',
    },
  },
};
