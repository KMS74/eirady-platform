import { Decimal } from 'decimal.js';

export const ZERO_DECIMAL = new Decimal(0);

export function toMoneyString(
  value: Decimal | { toFixed: (dp: number) => string } | string | number | null | undefined,
): string {
  if (value === null || value === undefined) {
    return '0.00';
  }
  if (typeof value === 'object' && 'toFixed' in value) {
    return value.toFixed(2);
  }
  return new Decimal(value).toFixed(2);
}
