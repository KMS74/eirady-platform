import { BadRequestException } from '@nestjs/common';
import { DEFAULT_TIMEZONE } from '@eirady/shared';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns the current calendar date (YYYY-MM-DD) in the specified IANA timezone.
 */
export function getTodayIsoInTimezone(
  timezone: string = DEFAULT_TIMEZONE,
  referenceInstant: Date = new Date(),
): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(referenceInstant);
}

/**
 * Formats a Prisma @db.Date (UTC midnight Date) into canonical YYYY-MM-DD without timezone drift.
 */
export function toIsoDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Parses a canonical YYYY-MM-DD calendar date string into a UTC-midnight Date suitable for Prisma @db.Date columns.
 */
export function parseIsoDateToUtcMidnight(isoDate: string): Date {
  if (!ISO_DATE_REGEX.test(isoDate)) {
    throw new BadRequestException(`Invalid ISO calendar date: ${isoDate}`);
  }
  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || toIsoDateString(parsed) !== isoDate) {
    throw new BadRequestException(`Non-existent calendar date: ${isoDate}`);
  }
  return parsed;
}
