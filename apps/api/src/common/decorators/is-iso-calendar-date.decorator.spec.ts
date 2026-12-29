import { validate } from 'class-validator';
import { IsIsoCalendarDate } from './is-iso-calendar-date.decorator.js';

class SampleDateDto {
  @IsIsoCalendarDate()
  date!: string;
}

describe('IsIsoCalendarDate', () => {
  it('accepts valid Gregorian calendar dates including leap day', async () => {
    const dto = Object.assign(new SampleDateDto(), { date: '2028-02-29' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it.each(['2026-02-31', '2027-02-29', '2026-13-01', '2026-00-10', 'not-a-date'])(
    'rejects invalid or non-existent calendar date "%s"',
    async (invalidDate) => {
      const dto = Object.assign(new SampleDateDto(), { date: invalidDate });
      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0]?.constraints?.['isIsoCalendarDate']).toContain(
        'valid YYYY-MM-DD calendar date',
      );
    },
  );
});
