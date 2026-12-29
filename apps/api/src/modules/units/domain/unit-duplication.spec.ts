import {
  normalizeDuplicateUnitCopies,
  normalizeDuplicateUnitNumbers,
  normalizeFloorValue,
} from './unit-duplication.js';

describe('normalizeFloorValue', () => {
  it('trims valid strings and collapses empty or nullish values to null', () => {
    expect(normalizeFloorValue(' 2 ')).toBe('2');
    expect(normalizeFloorValue(' الأرضي ')).toBe('الأرضي');
    expect(normalizeFloorValue('   ')).toBeNull();
    expect(normalizeFloorValue('')).toBeNull();
    expect(normalizeFloorValue(null)).toBeNull();
    expect(normalizeFloorValue(undefined)).toBeNull();
  });
});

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

describe('normalizeDuplicateUnitCopies', () => {
  it('applies per-copy floor overrides, falls back when omitted, and clears on null/blank', () => {
    const result = normalizeDuplicateUnitCopies({
      defaultFloor: '1',
      copies: [
        { unitNumber: ' شقة 2 ', floor: ' 2 ' },
        { unitNumber: 'شقة 3' },
        { unitNumber: 'شقة 4', floor: null },
        { unitNumber: 'شقة 5', floor: '   ' },
      ],
    });

    expect(result).toEqual({
      normalized: [
        { unitNumber: 'شقة 2', floor: '2' },
        { unitNumber: 'شقة 3', floor: '1' },
        { unitNumber: 'شقة 4', floor: null },
        { unitNumber: 'شقة 5', floor: null },
      ],
      duplicatesInBatch: [],
      hasEmpty: false,
    });
  });

  it('falls back to legacy unitNumbers with defaultFloor', () => {
    const result = normalizeDuplicateUnitCopies({
      defaultFloor: 'الأرضي',
      unitNumbers: ['101', ' 102 '],
    });

    expect(result).toEqual({
      normalized: [
        { unitNumber: '101', floor: 'الأرضي' },
        { unitNumber: '102', floor: 'الأرضي' },
      ],
      duplicatesInBatch: [],
      hasEmpty: false,
    });
  });

  it('detects empty and duplicate unit numbers in copies', () => {
    const result = normalizeDuplicateUnitCopies({
      defaultFloor: null,
      copies: [
        { unitNumber: '102', floor: '1' },
        { unitNumber: ' 102 ', floor: '2' },
        { unitNumber: '   ', floor: '3' },
      ],
    });

    expect(result.hasEmpty).toBe(true);
    expect(result.duplicatesInBatch).toEqual(['102']);
    expect(result.normalized).toEqual([
      { unitNumber: '102', floor: '1' },
      { unitNumber: '102', floor: '2' },
    ]);
  });

  it('returns empty normalized array when neither copies nor unitNumbers are supplied', () => {
    const result = normalizeDuplicateUnitCopies({
      defaultFloor: '1',
    });

    expect(result).toEqual({
      normalized: [],
      duplicatesInBatch: [],
      hasEmpty: false,
    });
  });
});

