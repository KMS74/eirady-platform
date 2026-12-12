import type { SupportedLocale } from '@pms/shared';
import { z } from 'zod';

const CUSTOM_VALIDATION_MESSAGES: Record<
  SupportedLocale,
  Record<string, string>
> = {
  ar: {
    endDateAfterStart: 'يجب أن يكون تاريخ نهاية العقد مساوياً أو لاحقاً لتاريخ البداية',
  },
  en: {
    endDateAfterStart: 'End date must be on or after start date',
  },
};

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
              ? `يجب أن يحتوي هذا الحقل على ${issue.minimum} أحرف على الأقل`
              : `Must be at least ${issue.minimum} characters`,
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
              ? `يجب ألا يتجاوز هذا الحقل ${issue.maximum} حرفاً`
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
            message: isAr
              ? 'يرجى إدخال بريد إلكتروني صحيح'
              : 'Please enter a valid email address',
          };
        }
        if (issue.validation === 'uuid') {
          return {
            message: isAr
              ? 'يرجى اختيار قيمة من القائمة'
              : 'Please select an option',
          };
        }
        if (issue.validation === 'regex') {
          return {
            message: isAr
              ? 'يرجى إدخال تاريخ أو صيغة صحيحة'
              : 'Please enter a valid date or format',
          };
        }
        return {
          message: isAr ? 'الصيغة المدخلة غير صحيحة' : 'Invalid format',
        };
      }

      case z.ZodIssueCode.invalid_enum_value:
      case z.ZodIssueCode.invalid_literal: {
        return {
          message: isAr
            ? 'يرجى اختيار قيمة صحيحة من القائمة'
            : 'Please select a valid option',
        };
      }

      case z.ZodIssueCode.custom: {
        const key =
          typeof issue.params?.i18nKey === 'string'
            ? issue.params.i18nKey
            : undefined;
        if (key && CUSTOM_VALIDATION_MESSAGES[locale][key]) {
          return { message: CUSTOM_VALIDATION_MESSAGES[locale][key]! };
        }
        return {
          message:
            issue.message ??
            (isAr ? 'البيانات المدخلة غير صحيحة' : 'Invalid input'),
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
