import { BadRequestException } from '@nestjs/common';
import {
  getTodayIsoInTimezone,
  parseIsoDateToUtcMidnight,
  toIsoDateString,
} from './date.utils.js';

describe('date.utils', () => {
  it('computes Cairo calendar date accurately across UTC midnight boundary', () => {
    // 22:30 UTC on Dec 31 is 00:30 Cairo (+02:00) on Jan 1
    const instant = new Date('2026-12-31T22:30:00.000Z');
    expect(getTodayIsoInTimezone('Africa/Cairo', instant)).toBe('2027-01-01');
    expect(getTodayIsoInTimezone('UTC', instant)).toBe('2026-12-31');
  });

  it('round-trips valid ISO calendar dates at UTC midnight without timezone shift', () => {
    const parsed = parseIsoDateToUtcMidnight('2027-02-28');
    expect(parsed.toISOString()).toBe('2027-02-28T00:00:00.000Z');
    expect(toIsoDateString(parsed)).toBe('2027-02-28');
  });

  it('rejects impossible calendar dates with BadRequestException (HTTP 400) rather than raw 500 Error', () => {
    expect(() => parseIsoDateToUtcMidnight('2027-02-29')).toThrow(
      BadRequestException,
    );
    expect(() => parseIsoDateToUtcMidnight('2027-02-29')).toThrow(
      /Non-existent calendar date/,
    );
    expect(() => parseIsoDateToUtcMidnight('2026-04-31')).toThrow(
      /Non-existent calendar date/,
    );
    expect(() => parseIsoDateToUtcMidnight('12-12-2026')).toThrow(
      BadRequestException,
    );
    expect(() => parseIsoDateToUtcMidnight('12-12-2026')).toThrow(
      /Invalid ISO calendar date/,
    );
  });
});
