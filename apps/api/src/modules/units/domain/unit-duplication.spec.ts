import { normalizeDuplicateUnitNumbers } from './unit-duplication';

describe('normalizeDuplicateUnitNumbers', () => {
  it('trims valid unit numbers and preserves order', () => {
    const result = normalizeDuplicateUnitNumbers([' 102 ', '103', ' 104']);
    expect(result).toEqual({
      normalized: ['102', '103', '104'],
      duplicatesInBatch: [],
      hasEmpty: false,
    });
  });

  it('flags empty or whitespace-only unit numbers', () => {
    const result = normalizeDuplicateUnitNumbers(['102', '   ', '103']);
    expect(result.hasEmpty).toBe(true);
    expect(result.normalized).toEqual(['102', '103']);
  });

  it('detects duplicate unit numbers within the same batch after trimming', () => {
    const result = normalizeDuplicateUnitNumbers([
      'Apt 2',
      ' Apt 2 ',
      'Apt 3',
      'Apt 2',
    ]);
    expect(result.hasEmpty).toBe(false);
    expect(result.duplicatesInBatch).toEqual(['Apt 2']);
  });

  it('supports Arabic unit numbers', () => {
    const result = normalizeDuplicateUnitNumbers(['شقة 2', 'شقة 3']);
    expect(result).toEqual({
      normalized: ['شقة 2', 'شقة 3'],
      duplicatesInBatch: [],
      hasEmpty: false,
    });
  });
});

