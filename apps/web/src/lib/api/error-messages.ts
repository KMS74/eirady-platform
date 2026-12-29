import type { SupportedLocale } from '@eirady/shared';
import { ApiClientError } from './client';

const ARABIC_MESSAGE_RULES: Array<{ pattern: RegExp; message: string }> = [
  {
    pattern: /invalid email or password/i,
    message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
  },
  {
    pattern: /account with this email already exists/i,
    message: 'يوجد حساب مسجل بهذا البريد الإلكتروني بالفعل',
  },
  {
    pattern: /verify your email address before signing in/i,
    message: 'يرجى تأكيد بريدك الإلكتروني أولاً قبل تسجيل الدخول',
  },
  {
    pattern: /verification link has expired/i,
    message: 'انتهت صلاحية رابط التحقق. يرجى طلب رابط جديد',
  },
  {
    pattern: /verification link has already been used/i,
    message: 'تم استخدام رابط التحقق هذا مسبقاً. يمكنك تسجيل الدخول مباشرة',
  },
  {
    pattern: /verification link is invalid/i,
    message: 'رابط التحقق غير صالح أو تم استبداله برابط أحدث',
  },
  {
    pattern: /unable to send verification email/i,
    message:
      'تعذر إرسال رسالة التحقق عبر البريد الإلكتروني حالياً. يرجى المحاولة مرة أخرى بعد قليل.',
  },
  {
    pattern: /password reset link has expired/i,
    message: 'انتهت صلاحية رابط إعادة تعيين كلمة المرور. يرجى طلب رابط جديد',
  },
  {
    pattern: /password reset link has already been used/i,
    message: 'تم استخدام رابط إعادة تعيين كلمة المرور مسبقاً',
  },
  {
    pattern: /password reset link is invalid/i,
    message: 'رابط إعادة تعيين كلمة المرور غير صالح أو تم استبداله برابط أحدث',
  },
  {
    pattern: /unable to send password reset email/i,
    message:
      'تعذر إرسال رسالة إعادة تعيين كلمة المرور حالياً. يرجى المحاولة مرة أخرى بعد قليل.',
  },
  {
    pattern: /your account is scheduled for deletion/i,
    message:
      'حسابك مجدول للحذف النهائي حالياً. ألغِ طلب الحذف من إعدادات البيانات والخصوصية لاستئناف التعديل.',
  },
  {
    pattern: /please type delete/i,
    message: 'يرجى كتابة كلمة DELETE أو حذف لتأكيد طلب حذف الحساب',
  },
  {
    pattern: /current password is incorrect/i,
    message: 'كلمة المرور الحالية غير صحيحة',
  },
  {
    pattern: /new password must differ/i,
    message: 'يجب أن تختلف كلمة المرور الجديدة عن كلمة المرور الحالية',
  },
  {
    pattern: /authentication required|invalid or expired authentication token|refresh session/i,
    message: 'انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى',
  },
  {
    pattern: /cannot archive a property that has active leases/i,
    message: 'لا يمكن أرشفة عقار يحتوي على عقود إيجار نشطة',
  },
  {
    pattern: /unit .* already exists in this property/i,
    message: 'رقم الوحدة مسجل بالفعل داخل هذا العقار',
  },
  {
    pattern: /units already exist in this property/i,
    message: 'توجد أرقام وحدات مسجلة بالفعل داخل هذا العقار',
  },
  {
    pattern: /duplicate unit numbers in request/i,
    message: 'توجد أرقام وحدات مكررة داخل نفس الطلب',
  },
  {
    pattern: /unit numbers must not be empty/i,
    message: 'يجب إدخال رقم لكل وحدة وعدم ترك أي رقم فارغاً',
  },
  {
    pattern: /cannot delete a unit that has an active lease/i,
    message:
      'لا يمكن حذف وحدة مرتبطة بعقد إيجار نشط. يرجى إنهاء العقد وأرشفة الوحدة بدلاً من ذلك.',
  },
  {
    pattern: /cannot delete a unit that has draft leases/i,
    message: 'لا يمكن حذف وحدة مرتبطة بعقود إيجار مسودة.',
  },
  {
    pattern: /cannot delete a unit with historical lease or rent schedule/i,
    message:
      'لا يمكن حذف وحدة لها سجل عقود أو أقساط سابقة. استخدم الأرشفة بدلاً من ذلك للحفاظ على السجل المالي.',
  },
  {
    pattern: /cannot delete a unit that has linked expense records/i,
    message:
      'لا يمكن حذف وحدة مرتبطة بمصروفات مسجلة. استخدم الأرشفة بدلاً من ذلك للحفاظ على السجل المالي.',
  },
  {
    pattern: /active lease.*overlaps/i,
    message: 'يوجد عقد إيجار نشط متداخل مع نفس الفترة لهذه الوحدة',
  },
  {
    pattern: /cannot (create|activate|assign) .* archived (property|unit)/i,
    message: 'لا يمكن تفعيل أو ربط عقد إيجار على عقار أو وحدة مؤرشفة',
  },
  {
    pattern: /cannot be overwritten directly on a non-draft lease/i,
    message:
      'لا يمكن تعديل شروط العقد النشط مباشرة؛ استخدم ملحق تعديل الإيجار أو الإنهاء المبكر.',
  },
  {
    pattern: /cannot delete an expired or terminated lease/i,
    message:
      'لا يمكن حذف عقد إيجار منتهي أو مفسوخ؛ يجب الاحتفاظ بالعقود التاريخية للسجل المالي.',
  },
  {
    pattern: /cannot delete .* lease that has payment records attached/i,
    message:
      'لا يمكن حذف عقد مرتبط بمدفوعات مسجلة. استخدم الإنهاء المبكر بدلاً من ذلك.',
  },
  {
    pattern: /cannot delete .* lease that has security deposit transactions attached/i,
    message:
      'لا يمكن حذف عقد مرتبط بحركات تأمين مسجلة. استخدم الإنهاء المبكر بدلاً من ذلك.',
  },
  {
    pattern: /cannot delete an active lease that has rent amendments/i,
    message:
      'لا يمكن حذف عقد نشط يحتوي على ملاحق تعديل إيجار. استخدم الإنهاء المبكر بدلاً من ذلك.',
  },
  {
    pattern: /cannot delete an active lease whose rent schedules have manual edits or voids/i,
    message:
      'لا يمكن حذف عقد نشط تحتوي أقساطه على تعديلات يدوية أو إلغاءات. استخدم الإنهاء المبكر بدلاً من ذلك.',
  },
  {
    pattern: /property and unit cannot be changed on an active lease/i,
    message: 'لا يمكن تغيير العقار أو الوحدة على عقد إيجار نشط.',
  },
  {
    pattern: /escalationValue must be a positive number/i,
    message: 'يرجى إدخال قيمة زيادة موجبة عند تفعيل الزيادة التلقائية.',
  },
  {
    pattern: /percentage rent escalation cannot exceed 100%/i,
    message: 'نسبة الزيادة السنوية لا يمكن أن تتجاوز 100%.',
  },
  {
    pattern: /escalationIntervalMonths must be an integer between 1 and 60/i,
    message: 'مدة تكرار الزيادة يجب أن تكون رقماً صحيحاً بين شهر و60 شهراً.',
  },
  {
    pattern: /move-in inspection already exists/i,
    message: 'يوجد محضر استلام مسجل بالفعل لهذا العقد.',
  },
  {
    pattern: /move-out inspection already exists/i,
    message: 'يوجد محضر تسليم مسجل بالفعل لهذا العقد.',
  },
  {
    pattern: /move-out inspection can only be created on an active/i,
    message: 'لا يمكن إنشاء محضر تسليم لعقد في حالة مسودة.',
  },
  {
    pattern: /finalized inspections are locked/i,
    message: 'المحضر المعتمد مقفول كدليل توثيق دائم ولا يمكن تعديله أو حذفه.',
  },
  {
    pattern: /already finalized/i,
    message: 'تم اعتماد وتثبيت هذا المحضر بالفعل.',
  },
  {
    pattern: /at least one checklist item is required/i,
    message: 'يجب وجود بند فحص واحد على الأقل قبل اعتماد المحضر.',
  },
  {
    pattern: /cannot delete a lease that has finalized unit handover inspections/i,
    message: 'لا يمكن حذف عقد يحتوي على محاضر استلام أو تسليم معتمدة.',
  },
  {
    pattern: /security deposit deductions can only be linked to a finalized move_out/i,
    message: 'يمكن ربط خصم التأمين بمحضر تسليم معتمد فقط.',
  },
  {
    pattern: /only image attachments .* inspection photos/i,
    message: 'يمكن إرفاق صور فقط (JPEG أو PNG أو WEBP) داخل محضر الحالة.',
  },
  {
    pattern: /cannot reopen an inspection linked to a posted deposit deduction/i,
    message:
      'لا يمكن إعادة فتح محضر مرتبط بخصم تأمين مسجل بالفعل؛ يمكنك إضافة ملحق بعد الاعتماد بدلاً من ذلك.',
  },
  {
    pattern: /previously finalized inspections cannot be deleted/i,
    message:
      'لا يمكن حذف محضر سبق اعتماده؛ استكمل تعديلك وأعد اعتماده للحفاظ على سجل المراجعة.',
  },
  {
    pattern: /addendums can only be appended to finalized inspections/i,
    message: 'يمكن إضافة الملاحق فقط على المحاضر المعتمدة.',
  },
  {
    pattern: /correction reason of at least 5 characters/i,
    message: 'يرجى كتابة سبب التعديل (5 أحرف على الأقل).',
  },
  {
    pattern: /cannot reopen an inspection after the tenant has digitally signed/i,
    message:
      'لا يمكن إعادة فتح المحضر بعد توقيع المستأجر إلكترونياً؛ يمكنك إضافة ملحق بعد الاعتماد بدلاً من ذلك.',
  },
  {
    pattern: /finalize the inspection first before generating a tenant share link/i,
    message: 'اعتمِد المحضر أولاً قبل إنشاء رابط المشاركة للمستأجر.',
  },
  {
    pattern: /already been signed by the tenant/i,
    message: 'تم توقيع هذا المحضر من المستأجر بالفعل.',
  },
  {
    pattern: /periodic inspections can only be created on an active lease/i,
    message: 'يمكن إنشاء فحص دوري فقط على عقد إيجار نشط.',
  },
  {
    pattern: /resolved or canceled maintenance tickets are closed/i,
    message: 'طلبات الصيانة المغلقة أو الملغاة لا يمكن تعديلها؛ افتح طلب متابعة جديد.',
  },
  {
    pattern: /cannot deduct maintenance cost from a security deposit because this ticket is not linked to a lease/i,
    message: 'لا يمكن الخصم من التأمين لأن طلب الصيانة غير مرتبط بعقد إيجار.',
  },
  {
    pattern: /combined owner expense and tenant deposit deduction .* cannot exceed actual maintenance cost/i,
    message: 'مجموع نصيب المالك ونصيب المستأجر لا يمكن أن يتجاوز التكلفة الفعلية للصيانة.',
  },
  {
    pattern: /only open maintenance tickets can be deleted/i,
    message: 'يمكن حذف طلبات الصيانة المفتوحة فقط؛ يمكنك إلغاء الطلب الجاري تنفيذه.',
  },
  {
    pattern: /cannot change the tenant on a lease that already has security deposit transactions/i,
    message: 'لا يمكن تغيير المستأجر على عقد يحتوي على حركات تأمين مسجلة.',
  },
  {
    pattern: /agreed security deposit .* cannot be less than the currently held deposit balance/i,
    message:
      'لا يمكن أن يقل مبلغ التأمين المتفق عليه عن رصيد التأمين المحتجز حالياً.',
  },
  {
    pattern: /cannot shorten the end date on an active lease with financial activity/i,
    message:
      'لا يمكن تقصير تاريخ نهاية عقد نشط به حركات مالية؛ استخدم الإنهاء المبكر بدلاً من ذلك.',
  },
  {
    pattern: /contractual terms are locked because payments have been recorded/i,
    message:
      'الشروط التعاقدية مقفلة لوجود مدفوعات مسجلة على هذا العقد. يمكنك تمديد تاريخ النهاية أو استخدام ملحق تعديل الإيجار / الإنهاء المبكر.',
  },
  {
    pattern: /contractual terms are locked because rent amendments have been recorded/i,
    message:
      'الشروط التعاقدية مقفلة لوجود ملاحق تعديل إيجار على هذا العقد. يمكنك تمديد تاريخ النهاية أو إضافة ملحق إيجار جديد.',
  },
  {
    pattern: /contractual terms are locked because rent schedules have manual edits or voids/i,
    message:
      'الشروط التعاقدية مقفلة لوجود تعديلات يدوية أو إلغاءات على الأقساط. يمكنك تمديد تاريخ النهاية أو تعديل الأقساط بشكل فردي.',
  },
  {
    pattern: /expired or terminated leases are historical records/i,
    message:
      'العقود المنتهية أو المفسوخة هي سجلات تاريخية؛ يمكن تحديث الملاحظات ومرفق العقد فقط.',
  },
  {
    pattern: /contractual terms cannot be modified on an expired or terminated lease/i,
    message:
      'لا يمكن تعديل الشروط التعاقدية على عقد منتهي أو مفسوخ؛ يمكن تحديث الملاحظات ومرفق العقد فقط.',
  },
  {
    pattern: /an audit reason .* is required when (extending|modifying contractual terms)/i,
    message: 'يجب إدخال سبب موثق (3 أحرف على الأقل) عند تعديل أو تمديد عقد نشط.',
  },
  {
    pattern: /cannot amend rent across schedules that already have allocated payments/i,
    message:
      'لا يمكن تعديل الإيجار على أقساط بها مدفوعات مسددة بالفعل. اختر فترة مستقبلية لاحقة.',
  },
  {
    pattern: /newRent must differ from the current monthly rent/i,
    message: 'يجب أن يختلف الإيجار الجديد عن الإيجار الشهري الحالي',
  },
  {
    pattern: /no future rent schedules exist on or after/i,
    message: 'لا توجد أقساط مستقبلية تبدأ من هذا التاريخ أو بعده',
  },
  {
    pattern: /terminatedAt must fall within/i,
    message: 'يجب أن يقع تاريخ الإنهاء الفعلي ضمن مدة العقد',
  },
  {
    pattern: /schedules starting after the termination date already have allocated payments/i,
    message:
      'توجد أقساط بعد تاريخ الإنهاء بها مدفوعات مخصصة؛ يرجى عكسها أولاً قبل الإنهاء.',
  },
  {
    pattern: /deposit .* cannot exceed currently held deposit balance/i,
    message: 'لا يمكن أن يتجاوز مبلغ الخصم أو الرد رصيد التأمين المحتجز حالياً',
  },
  {
    pattern: /cannot reverse deposit collection while deductions or refunds/i,
    message: 'لا يمكن عكس تحصيل التأمين لوجود خصومات أو عمليات رد مرتبطة به',
  },
  {
    pattern: /cannot reduce amountDue .* below already allocated/i,
    message: 'لا يمكن تقليل المبلغ المستحق عن المبلغ المسدد بالفعل',
  },
  {
    pattern: /cannot void a rent schedule that has active payment allocations/i,
    message: 'لا يمكن إلغاء قسط يحتوي على مدفوعات مسددة بالفعل',
  },
  {
    pattern: /cannot modify a voided rent schedule/i,
    message: 'لا يمكن تعديل قسط تم إلغاؤه مسبقاً',
  },
  {
    pattern: /cannot roll back edits on a voided rent schedule/i,
    message: 'لا يمكن التراجع عن تعديلات قسط ملغى؛ يرجى استعادة القسط أولاً',
  },
  {
    pattern: /cannot restore a rent schedule that was voided due to early lease termination/i,
    message: 'لا يمكن استعادة قسط تم إلغاؤه بسبب الإنهاء المبكر لعقد الإيجار',
  },
  {
    pattern: /cannot restore a rent schedule on a draft lease/i,
    message: 'لا يمكن استعادة قسط على عقد إيجار في حالة مسودة',
  },
  {
    pattern: /cannot roll back amountDue .* below already allocated/i,
    message: 'لا يمكن التراجع إلى مبلغ أقل من المبلغ المسدد بالفعل على هذا القسط',
  },
  {
    pattern: /rent schedule already matches this revision/i,
    message: 'القسط مطابق بالفعل لهذه النسخة ولا يوجد تغيير للتراجع عنه',
  },
  {
    pattern: /no reversible audit history entry found/i,
    message: 'لا توجد حركة قابلة للتراجع في سجل هذا القسط',
  },
  {
    pattern: /this audit entry cannot be rolled back/i,
    message: 'لا يمكن التراجع عن هذا السجل',
  },
  {
    pattern: /cannot roll back payments on a voided rent schedule/i,
    message: 'لا يمكن التراجع عن مدفوعات قسط ملغى',
  },
  {
    pattern: /has no active payment allocations to roll back/i,
    message: 'لا توجد مدفوعات نشطة على هذا القسط للتراجع عنها',
  },
  {
    pattern: /selected payment allocations are invalid or already reversed/i,
    message: 'بعض تخصيصات المدفوعات المحددة غير صالحة أو تم عكسها مسبقاً',
  },
  {
    pattern: /at least one active payment allocation must be selected/i,
    message: 'يجب اختيار تخصيص دفعة نشط واحد على الأقل للتراجع عنه',
  },
  {
    pattern: /allocation .* exceeds remaining balance/i,
    message: 'المبلغ المخصص يتجاوز الرصيد المتبقي على القسط المحدد',
  },
  {
    pattern: /total allocations .* exceed available payment amount/i,
    message: 'مجموع التخصيصات يتجاوز قيمة الدفعة المتاحة',
  },
  {
    pattern: /payment is already reversed/i,
    message: 'تم عكس هذه الدفعة مسبقاً',
  },
  {
    pattern: /expense is already reversed/i,
    message: 'تم عكس هذا المصروف مسبقاً',
  },
  {
    pattern: /no remaining unallocated credit/i,
    message: 'لا يوجد رصيد مقدم متبقٍ في هذه الدفعة للتخصيص',
  },
  {
    pattern: /no unpaid rent schedules are available/i,
    message: 'لا توجد أقساط غير مدفوعة على هذا العقد لتخصيص الرصيد عليها',
  },
  {
    pattern: /cannot allocate payment to a voided rent schedule/i,
    message: 'لا يمكن تخصيص دفعة على قسط ملغى',
  },
  {
    pattern: /unsupported file format/i,
    message: 'صيغة الملف غير مدعومة. الصيغ المسموحة: PDF أو JPEG أو PNG أو WEBP',
  },
  {
    pattern: /exceeds maximum allowed size/i,
    message: 'حجم الملف يتجاوز الحد الأقصى المسموح به (10 ميجابايت)',
  },
  {
    pattern: /endDate must be on or after startDate/i,
    message: 'يجب أن يكون تاريخ نهاية العقد مساوياً أو لاحقاً لتاريخ البداية',
  },
  {
    pattern: /too many requests|throttler/i,
    message: 'تم تجاوز عدد المحاولات المسموح به، يرجى الانتظار دقيقة ثم المحاولة مجدداً',
  },
  {
    pattern: /not found/i,
    message: 'العنصر المطلوب غير موجود أو لا تملك صلاحية الوصول إليه',
  },
  {
    pattern: /same unique value already exists/i,
    message: 'القيمة المدخلة مسجلة بالفعل ولا يمكن تكرارها',
  },
  {
    pattern: /validation failed/i,
    message: 'يرجى مراجعة البيانات المدخلة والتأكد من صحتها',
  },
  {
    pattern: /cannot (create|activate|duplicate) an active unit (inside|into) an archived property/i,
    message: 'لا يمكن إنشاء أو تفعيل وحدة نشطة داخل عقار مؤرشف. استعد العقار أولاً.',
  },
  {
    pattern: /cannot delete an attachment linked to a posted financial record/i,
    message: 'لا يمكن حذف مرفق مرتبط بقيد مالي معتمد أو عقد غير مسودة حفاظاً على سجل المراجعة.',
  },
  {
    pattern: /plan limit reached for units/i,
    message:
      'وصلت إلى الحد الأقصى لعدد الوحدات في باقتك الحالية. قم بترقية الباقة لإضافة المزيد.',
  },
  {
    pattern: /plan limit reached for properties/i,
    message:
      'وصلت إلى الحد الأقصى لعدد العقارات في باقتك الحالية. قم بترقية الباقة لإضافة المزيد.',
  },
  {
    pattern: /plan limit reached for storage/i,
    message:
      'وصلت إلى الحد الأقصى لمساحة تخزين المرفقات في باقتك الحالية. قم بترقية الباقة لرفع المزيد.',
  },
  {
    pattern: /is not included in your current .* plan/i,
    message: 'هذه الميزة متاحة في الباقات الأعلى. قم بالترقية لتفعيلها.',
  },
  {
    pattern: /cannot purchase a lower tier while your current paid period is still active/i,
    message:
      'لا يمكن الانتقال إلى باقة أقل أثناء سريان فترتك المدفوعة الحالية. يمكنك الإلغاء بنهاية الفترة ثم اختيار الباقة الأقل.',
  },
  {
    pattern: /only an active paid subscription can be scheduled for cancellation/i,
    message: 'يمكن إلغاء الاشتراكات المدفوعة النشطة فقط.',
  },
  {
    pattern: /only a canceled subscription within its paid period can be resumed/i,
    message: 'يمكن استعادة الاشتراك الملغى أثناء سريان فترته المدفوعة فقط.',
  },
  {
    pattern: /unable to reach payment gateway|payment gateway rejected/i,
    message:
      'تعذر الاتصال ببوابة الدفع حالياً. يرجى المحاولة مرة أخرى بعد قليل.',
  },
  {
    pattern: /failed to fetch|networkerror|load failed/i,
    message: 'تعذر الاتصال بالخادم. تأكد من اتصالك وحاول مرة أخرى.',
  },
];

export function localizeApiError(
  error: unknown,
  locale: SupportedLocale,
): string {
  const isAr = locale === 'ar';
  const fallback = isAr
    ? 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.'
    : 'Something went wrong. Please try again.';

  const rawMessage =
    error instanceof ApiClientError || error instanceof Error
      ? error.message
      : '';

  if (!rawMessage) {
    return fallback;
  }

  if (!isAr) {
    if (/failed to fetch|networkerror|load failed/i.test(rawMessage)) {
      return 'Could not connect to the server. Please check your connection and try again.';
    }
    return rawMessage;
  }

  for (const rule of ARABIC_MESSAGE_RULES) {
    if (rule.pattern.test(rawMessage)) {
      return rule.message;
    }
  }

  // If the backend already returned an Arabic message, preserve it verbatim
  if (/[\u0600-\u06FF]/.test(rawMessage)) {
    return rawMessage;
  }

  return fallback;
}
