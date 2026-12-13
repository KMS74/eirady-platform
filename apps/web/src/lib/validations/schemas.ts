import { z } from 'zod';
import type { ValidationMessageKey } from './zod-error-map';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_CHARS_REGEX = /^[+\d\s().-]+$/;
const EGYPT_LOCAL_MOBILE_REGEX = /^01[0125]\d{8}$/;
const EGYPT_INTL_MOBILE_REGEX = /^(\+?20|0020)1[0125]\d{8}$/;
const EGYPT_LANDLINE_REGEX = /^0[2-9]\d{7,8}$/;
const GENERAL_PHONE_DIGITS_REGEX = /^\+?\d{8,15}$/;

const MAX_MONEY_AMOUNT = 100_000_000;
const MAX_AREA_SQM = 100_000;

function addKeyIssue(
  ctx: z.RefinementCtx,
  i18nKey: ValidationMessageKey,
): void {
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    params: { i18nKey },
  });
}

/**
 * Validates Egyptian mobile numbers (010/011/012/015 + 8 digits, with or without +20),
 * Egyptian landlines, and general international phone numbers (8–15 digits, no letters).
 */
export function isValidPhoneNumber(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || !PHONE_ALLOWED_CHARS_REGEX.test(trimmed)) {
    return false;
  }

  const compact = trimmed.replace(/[\s().-]/g, '');

  // Reject multiple '+' or '+' not at the start
  if (compact.lastIndexOf('+') > 0) {
    return false;
  }

  // If it starts with Egyptian mobile prefix (01...), enforce exact 11-digit mobile format
  if (compact.startsWith('01')) {
    return EGYPT_LOCAL_MOBILE_REGEX.test(compact);
  }

  // If it uses Egypt country code (+20 / 20 / 0020) for mobile (1...), enforce exact format
  if (/^(\+?20|0020)1/.test(compact)) {
    return EGYPT_INTL_MOBILE_REGEX.test(compact);
  }

  if (compact.startsWith('0') && !compact.startsWith('00')) {
    return EGYPT_LANDLINE_REGEX.test(compact);
  }

  const normalized = compact.startsWith('00')
    ? `+${compact.slice(2)}`
    : compact;
  return GENERAL_PHONE_DIGITS_REGEX.test(normalized);
}

/**
 * Validates that an ISO YYYY-MM-DD string represents an actual calendar date.
 */
export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-6;
}

export function fullNameSchema(maxLength = 150) {
  return z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      if (!val) {
        addKeyIssue(ctx, 'fullNameRequired');
        return;
      }
      if (val.length < 2) {
        addKeyIssue(ctx, 'fullNameMin');
        return;
      }
      if (val.length > maxLength) {
        addKeyIssue(ctx, 'textTooLong');
      }
    });
}

export function requiredEmailSchema(maxLength = 255) {
  return z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      if (!val) {
        addKeyIssue(ctx, 'emailRequired');
        return;
      }
      if (val.length > maxLength) {
        addKeyIssue(ctx, 'textTooLong');
        return;
      }
      if (!EMAIL_REGEX.test(val)) {
        addKeyIssue(ctx, 'emailInvalid');
      }
    });
}

export function optionalEmailSchema(maxLength = 255) {
  return z
    .string()
    .trim()
    .optional()
    .superRefine((val, ctx) => {
      if (!val) return;
      if (val.length > maxLength) {
        addKeyIssue(ctx, 'textTooLong');
        return;
      }
      if (!EMAIL_REGEX.test(val)) {
        addKeyIssue(ctx, 'emailInvalid');
      }
    });
}

export const requiredPhoneSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    if (!val) {
      addKeyIssue(ctx, 'phoneRequired');
      return;
    }
    if (val.length > 30 || !isValidPhoneNumber(val)) {
      addKeyIssue(ctx, 'phoneInvalid');
    }
  });

export const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .superRefine((val, ctx) => {
    if (!val) return;
    if (val.length > 30 || !isValidPhoneNumber(val)) {
      addKeyIssue(ctx, 'phoneInvalid');
    }
  });

export const requiredPasswordSchema = z.string().superRefine((val, ctx) => {
  if (!val) {
    addKeyIssue(ctx, 'passwordRequired');
  }
});

export const newPasswordSchema = z.string().superRefine((val, ctx) => {
  if (!val) {
    addKeyIssue(ctx, 'passwordRequired');
    return;
  }
  if (val.length < 8) {
    addKeyIssue(ctx, 'passwordMin');
    return;
  }
  if (val.length > 128) {
    addKeyIssue(ctx, 'textTooLong');
  }
});

export function requiredUuidSchema(
  i18nKey: ValidationMessageKey = 'selectRequired',
) {
  return z.string().superRefine((val, ctx) => {
    if (!val || !UUID_REGEX.test(val)) {
      addKeyIssue(ctx, i18nKey);
    }
  });
}

export const isoDateSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    if (!val) {
      addKeyIssue(ctx, 'dateRequired');
      return;
    }
    if (!isValidIsoDate(val)) {
      addKeyIssue(ctx, 'dateInvalid');
    }
  });

export function moneyAmountSchema(options: { allowZero?: boolean } = {}) {
  const { allowZero = false } = options;

  return z.preprocess(
    (val) => {
      if (val === '' || val === null || val === undefined) {
        return Number.NaN;
      }
      if (typeof val === 'number') {
        return val;
      }
      if (typeof val === 'string') {
        return Number(val.trim());
      }
      return Number.NaN;
    },
    z
      .any()
      .superRefine((val, ctx) => {
        if (typeof val !== 'number' || !Number.isFinite(val)) {
          addKeyIssue(ctx, 'amountRequired');
          return;
        }
        if (allowZero ? val < 0 : val <= 0) {
          addKeyIssue(ctx, allowZero ? 'amountNonNegative' : 'amountPositive');
          return;
        }
        if (!hasAtMostTwoDecimals(val)) {
          addKeyIssue(ctx, 'amountDecimals');
          return;
        }
        if (val > MAX_MONEY_AMOUNT) {
          addKeyIssue(ctx, 'amountTooLarge');
        }
      })
      .transform((val) => val as number),
  );
}

export const dueDaySchema = z.preprocess(
  (val) => {
    if (val === '' || val === null || val === undefined) {
      return Number.NaN;
    }
    return Number(val);
  },
  z
    .any()
    .superRefine((val, ctx) => {
      if (
        typeof val !== 'number' ||
        !Number.isInteger(val) ||
        val < 1 ||
        val > 31
      ) {
        addKeyIssue(ctx, 'dueDayRange');
      }
    })
    .transform((val) => val as number),
);

export const optionalPositiveAreaSchema = z
  .string()
  .trim()
  .optional()
  .superRefine((val, ctx) => {
    if (!val) return;
    const parsed = Number(val);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      addKeyIssue(ctx, 'areaPositive');
      return;
    }
    if (parsed > MAX_AREA_SQM) {
      addKeyIssue(ctx, 'areaTooLarge');
    }
  });

export function auditReasonSchema(maxLength = 1000) {
  return z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      if (!val) {
        addKeyIssue(ctx, 'auditReasonRequired');
        return;
      }
      if (val.length < 3) {
        addKeyIssue(ctx, 'auditReasonMin');
        return;
      }
      if (val.length > maxLength) {
        addKeyIssue(ctx, 'textTooLong');
      }
    });
}

export function requiredTextSchema(
  minLength: number,
  maxLength: number,
  minKey: ValidationMessageKey,
  requiredKey?: ValidationMessageKey,
) {
  return z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      if (!val) {
        addKeyIssue(ctx, requiredKey ?? minKey);
        return;
      }
      if (val.length < minLength) {
        addKeyIssue(ctx, minKey);
        return;
      }
      if (val.length > maxLength) {
        addKeyIssue(ctx, 'textTooLong');
      }
    });
}
