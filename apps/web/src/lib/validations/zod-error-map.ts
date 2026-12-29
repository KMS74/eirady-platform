import type { SupportedLocale } from '@eirady/shared';
import { z } from 'zod';

export type ValidationMessageKey =
  | 'required'
  | 'fullNameRequired'
  | 'fullNameMin'
  | 'emailRequired'
  | 'emailInvalid'
  | 'phoneRequired'
  | 'phoneInvalid'
  | 'passwordRequired'
  | 'passwordMin'
  | 'newPasswordMustDiffer'
  | 'selectRequired'
  | 'selectProperty'
  | 'selectUnit'
  | 'selectTenant'
  | 'selectLease'
  | 'propertyNameRequired'
  | 'cityRequired'
  | 'addressRequired'
  | 'unitNumberRequired'
  | 'areaPositive'
  | 'areaTooLarge'
  | 'dateRequired'
  | 'dateInvalid'
  | 'endDateAfterStart'
  | 'amountRequired'
  | 'amountPositive'
  | 'amountNonNegative'
  | 'amountDecimals'
  | 'amountTooLarge'
  | 'dueDayRange'
  | 'escalationValueRequired'
  | 'escalationPercentRange'
  | 'escalationIntervalRange'
  | 'auditReasonRequired'
  | 'auditReasonMin'
  | 'descriptionRequired'
  | 'descriptionMin'
  | 'textTooLong';

const CUSTOM_VALIDATION_MESSAGES: Record<
  SupportedLocale,
  Record<ValidationMessageKey, string>
> = {
  ar: {
    required: 'هذا الحقل مطلوب',
    fullNameRequired: 'يرجى إدخال الاسم الكامل',
    fullNameMin: 'يرجى إدخال اسم صحيح (حرفان على الأقل)',
    emailRequired: 'يرجى إدخال البريد الإلكتروني',
    emailInvalid: 'يرجى إدخال بريد إلكتروني صحيح (مثال: name@example.com)',
    phoneRequired: 'يرجى إدخال رقم الهاتف',
    phoneInvalid: 'يرجى إدخال رقم هاتف صحيح (مثال: 01012345678)',
    passwordRequired: 'يرجى إدخال كلمة المرور',
    passwordMin: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل',
    newPasswordMustDiffer:
      'يجب أن تختلف كلمة المرور الجديدة عن كلمة المرور الحالية',
    selectRequired: 'يرجى اختيار قيمة من القائمة',
    selectProperty: 'يرجى اختيار العقار',
    selectUnit: 'يرجى اختيار الوحدة',
    selectTenant: 'يرجى اختيار المستأجر',
    selectLease: 'يرجى اختيار عقد الإيجار',
    propertyNameRequired: 'يرجى إدخال اسم العقار (حرفان على الأقل)',
    cityRequired: 'يرجى إدخال المدينة (حرفان على الأقل)',
    addressRequired: 'يرجى إدخال العنوان (3 أحرف على الأقل)',
    unitNumberRequired: 'يرجى إدخال رقم أو كود الوحدة',
    areaPositive: 'يجب أن تكون المساحة رقماً موجباً أكبر من صفر',
    areaTooLarge: 'قيمة المساحة غير منطقية، يرجى التحقق منها',
    dateRequired: 'يرجى اختيار التاريخ',
    dateInvalid: 'يرجى إدخال تاريخ صحيح',
    endDateAfterStart:
      'يجب أن يكون تاريخ نهاية العقد مساوياً أو لاحقاً لتاريخ البداية',
    amountRequired: 'يرجى إدخال المبلغ',
    amountPositive: 'يجب أن يكون المبلغ أكبر من صفر',
    amountNonNegative: 'لا يمكن أن يكون المبلغ سالباً',
    amountDecimals: 'يُسمح بحد أقصى رقمين عشريين (قرش)',
    amountTooLarge: 'المبلغ المدخل يتجاوز الحد المسموح به',
    dueDayRange: 'يجب أن يكون يوم الاستحقاق رقماً صحيحاً بين 1 و 31',
    escalationValueRequired: 'يرجى إدخال قيمة الزيادة (أكبر من صفر)',
    escalationPercentRange: 'يجب أن تكون نسبة الزيادة بين 0.01% و 100%',
    escalationIntervalRange: 'يجب أن تكون مدة تكرار الزيادة بين 1 و 60 شهراً',
    auditReasonRequired: 'يرجى إدخال سبب التعديل',
    auditReasonMin: 'يرجى توضيح السبب (3 أحرف على الأقل)',
    descriptionRequired: 'يرجى إدخال الوصف',
    descriptionMin: 'يرجى إدخال وصف واضح (3 أحرف على الأقل)',
    textTooLong: 'النص المدخل أطول من الحد المسموح به',
  },
  en: {
    required: 'This field is required',
    fullNameRequired: 'Please enter the full name',
    fullNameMin: 'Please enter a valid name (at least 2 characters)',
    emailRequired: 'Please enter an email address',
    emailInvalid: 'Please enter a valid email address (e.g., name@example.com)',
    phoneRequired: 'Please enter a phone number',
    phoneInvalid: 'Please enter a valid phone number (e.g., 01012345678)',
    passwordRequired: 'Please enter a password',
    passwordMin: 'Password must be at least 8 characters',
    newPasswordMustDiffer:
      'New password must be different from your current password',
    selectRequired: 'Please select an option',
    selectProperty: 'Please select a property',
    selectUnit: 'Please select a unit',
    selectTenant: 'Please select a tenant',
    selectLease: 'Please select a lease',
    propertyNameRequired: 'Please enter a property name (at least 2 characters)',
    cityRequired: 'Please enter a city (at least 2 characters)',
    addressRequired: 'Please enter an address (at least 3 characters)',
    unitNumberRequired: 'Please enter a unit number or code',
    areaPositive: 'Area must be a positive number greater than zero',
    areaTooLarge: 'Area value is too large, please double-check',
    dateRequired: 'Please select a date',
    dateInvalid: 'Please enter a valid date',
    endDateAfterStart: 'End date must be on or after start date',
    amountRequired: 'Please enter an amount',
    amountPositive: 'Amount must be greater than zero',
    amountNonNegative: 'Amount cannot be negative',
    amountDecimals: 'At most 2 decimal places are allowed',
    amountTooLarge: 'Amount exceeds the maximum allowed limit',
    dueDayRange: 'Due day must be a whole number between 1 and 31',
    escalationValueRequired: 'Please enter a positive escalation value',
    escalationPercentRange: 'Percentage increase must be between 0.01% and 100%',
    escalationIntervalRange: 'Escalation interval must be between 1 and 60 months',
    auditReasonRequired: 'Please enter a reason',
    auditReasonMin: 'Please provide a brief reason (at least 3 characters)',
    descriptionRequired: 'Please enter a description',
    descriptionMin: 'Please enter a clear description (at least 3 characters)',
    textTooLong: 'Text exceeds the maximum allowed length',
  },
};

function formatArabicCharCount(count: number | bigint): string {
  const n = Number(count);
  if (n === 2) return 'حرفين';
  if (n >= 3 && n <= 10) return `${n} أحرف`;
  return `${n} حرفاً`;
}

export function createLocalizedZodErrorMap(
  locale: SupportedLocale,
): z.ZodErrorMap {
  return (issue, ctx) => {
    const isAr = locale === 'ar';

    switch (issue.code) {
      case z.ZodIssueCode.invalid_type: {
        if (
          issue.received === 'undefined' ||
          issue.received === 'null' ||
          issue.received === 'nan'
        ) {
          if (issue.expected === 'number') {
            return {
              message: isAr
                ? 'يرجى إدخال رقم صحيح'
                : 'Please enter a valid number',
            };
          }
          return {
            message: isAr ? 'هذا الحقل مطلوب' : 'This field is required',
          };
        }
        return {
          message: isAr
            ? 'يرجى إدخال قيمة صحيحة'
            : 'Please enter a valid value',
        };
      }

      case z.ZodIssueCode.too_small: {
        if (issue.type === 'string') {
          if (issue.minimum <= 1) {
            return {
              message: isAr ? 'هذا الحقل مطلوب' : 'This field is required',
            };
          }
          return {
            message: isAr
              ? `يرجى إدخال ${formatArabicCharCount(issue.minimum)} على الأقل`
              : `Please enter at least ${issue.minimum} characters`,
          };
        }
        if (issue.type === 'number') {
          if (!issue.inclusive) {
            return {
              message: isAr
                ? `يجب أن تكون القيمة أكبر من ${issue.minimum}`
                : `Must be greater than ${issue.minimum}`,
            };
          }
          return {
            message: isAr
              ? `يجب أن تكون القيمة ${issue.minimum} أو أكثر`
              : `Must be at least ${issue.minimum}`,
          };
        }
        return {
          message: isAr ? 'القيمة أقل من الحد المسموح' : ctx.defaultError,
        };
      }

      case z.ZodIssueCode.too_big: {
        if (issue.type === 'string') {
          return {
            message: isAr
              ? `يجب ألا يتجاوز النص ${formatArabicCharCount(issue.maximum)}`
              : `Must be at most ${issue.maximum} characters`,
          };
        }
        if (issue.type === 'number') {
          return {
            message: isAr
              ? `يجب ألا تتجاوز القيمة ${issue.maximum}`
              : `Must be at most ${issue.maximum}`,
          };
        }
        return {
          message: isAr ? 'القيمة أكبر من الحد المسموح' : ctx.defaultError,
        };
      }

      case z.ZodIssueCode.invalid_string: {
        if (issue.validation === 'email') {
          return {
            message: CUSTOM_VALIDATION_MESSAGES[locale].emailInvalid,
          };
        }
        if (issue.validation === 'uuid') {
          return {
            message: CUSTOM_VALIDATION_MESSAGES[locale].selectRequired,
          };
        }
        if (issue.validation === 'regex') {
          return {
            message: isAr
              ? 'يرجى إدخال قيمة بصيغة صحيحة'
              : 'Please enter a valid format',
          };
        }
        return {
          message: isAr ? 'الصيغة المدخلة غير صحيحة' : 'Invalid format',
        };
      }

      case z.ZodIssueCode.invalid_enum_value:
      case z.ZodIssueCode.invalid_literal: {
        return {
          message: CUSTOM_VALIDATION_MESSAGES[locale].selectRequired,
        };
      }

      case z.ZodIssueCode.custom: {
        const key =
          typeof issue.params?.i18nKey === 'string'
            ? (issue.params.i18nKey as ValidationMessageKey)
            : undefined;
        if (key && CUSTOM_VALIDATION_MESSAGES[locale][key]) {
          return { message: CUSTOM_VALIDATION_MESSAGES[locale][key] };
        }
        return {
          message:
            issue.message ??
            (isAr ? 'يرجى التحقق من القيمة المدخلة' : 'Please check this value'),
        };
      }

      default:
        return {
          message: isAr ? 'يرجى التحقق من البيانات المدخلة' : ctx.defaultError,
        };
    }
  };
}

let activeZodLocale: SupportedLocale | null = null;

export function applyLocalizedZodErrorMap(locale: SupportedLocale): void {
  if (activeZodLocale === locale) {
    return;
  }
  activeZodLocale = locale;
  z.setErrorMap(createLocalizedZodErrorMap(locale));
}
