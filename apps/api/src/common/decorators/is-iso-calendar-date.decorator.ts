import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

/**
 * Validates that a string is both formatted as YYYY-MM-DD and represents
 * a real Gregorian calendar date (rejecting e.g. 2026-02-31 or 2026-13-01).
 */
export function IsIsoCalendarDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isIsoCalendarDate',
      target: object.constructor,
      propertyName,
      options: {
        message: (args: ValidationArguments) =>
          `${args.property} must be a valid YYYY-MM-DD calendar date`,
        ...validationOptions,
      },
      validator: {
        validate(value: unknown): boolean {
          return isValidIsoCalendarDate(value);
        },
      },
    });
  };
}
