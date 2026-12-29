import { ItemCondition } from '@eirady/shared';
import {
  buildInspectionComparison,
  computeMeterDelta,
} from './inspection-comparison.js';

describe('inspection-comparison', () => {
  it('computes utility meter deltas and flags negative readings cleanly', () => {
    expect(computeMeterDelta('1200.50', '1650.75')).toEqual({
      moveIn: '1200.50',
      moveOut: '1650.75',
      delta: '450.25',
      isNegative: false,
    });

    expect(computeMeterDelta('1200.00', '1100.00')).toEqual({
      moveIn: '1200.00',
      moveOut: '1100.00',
      delta: '-100.00',
      isNegative: true,
    });

    expect(computeMeterDelta('1200.00', null)).toEqual({
      moveIn: '1200.00',
      moveOut: null,
      delta: null,
      isNegative: false,
    });
  });

  it('pairs items by areaKey, flags worsened items, ignores NOT_APPLICABLE, and builds bilingual deduction reasons', () => {
    const result = buildInspectionComparison(
      {
        electricityMeter: '1000.00',
        waterMeter: '200.00',
        gasMeter: '50.50',
        keysCount: 3,
        items: [
          {
            areaKey: 'WALLS_PAINT',
            label: 'الدهانات والحوائط',
            condition: ItemCondition.GOOD,
            notes: null,
            sortOrder: 0,
            photos: [],
          },
          {
            areaKey: 'AIR_CONDITIONING',
            label: 'التكييفات',
            condition: ItemCondition.FAIR,
            notes: 'ريموت واحد',
            sortOrder: 1,
            photos: [],
          },
          {
            areaKey: 'KITCHEN',
            label: 'المطبخ',
            condition: ItemCondition.GOOD,
            notes: null,
            sortOrder: 2,
            photos: [],
          },
          {
            areaKey: 'CUSTOM_HEATER',
            label: 'سخان غاز',
            condition: ItemCondition.GOOD,
            notes: null,
            sortOrder: 3,
            photos: [],
          },
        ],
      },
      {
        electricityMeter: '1425.25',
        waterMeter: '240.00',
        gasMeter: null,
        keysCount: 2,
        items: [
          {
            areaKey: 'WALLS_PAINT',
            label: 'الدهانات والحوائط',
            condition: ItemCondition.DAMAGED,
            notes: 'خدوش بالريسبشن',
            sortOrder: 0,
            photos: [],
          },
          {
            areaKey: 'AIR_CONDITIONING',
            label: 'التكييفات',
            condition: ItemCondition.NOT_APPLICABLE,
            notes: null,
            sortOrder: 1,
            photos: [],
          },
          {
            areaKey: 'KITCHEN',
            label: 'المطبخ',
            condition: ItemCondition.GOOD,
            notes: null,
            sortOrder: 2,
            photos: [],
          },
          {
            areaKey: 'CUSTOM_HEATER',
            label: 'سخان غاز',
            condition: ItemCondition.MISSING,
            notes: 'غير موجود',
            sortOrder: 3,
            photos: [],
          },
        ],
      },
    );

    expect(result.worsenedCount).toBe(2);
    expect(result.rows.map((r) => [r.areaKey, r.worsened])).toEqual([
      ['WALLS_PAINT', true],
      ['AIR_CONDITIONING', false], // NOT_APPLICABLE never counts as worsened
      ['KITCHEN', false],
      ['CUSTOM_HEATER', true],
    ]);

    expect(result.meters.electricity.delta).toBe('425.25');
    expect(result.meters.water.delta).toBe('40.00');
    expect(result.meters.gas.delta).toBeNull();
    expect(result.keysDelta).toEqual({ moveIn: 3, moveOut: 2, delta: -1 });

    expect(result.suggestedDeductionReasonAr).toContain('الدهانات والحوائط');
    expect(result.suggestedDeductionReasonAr).toContain('خدوش بالريسبشن');
    expect(result.suggestedDeductionReasonAr).toContain('سخان غاز');
    expect(result.suggestedDeductionReasonEn).toContain('Walls & Paint');
    expect(result.suggestedDeductionReasonEn).toContain('سخان غاز');
  });

  it('tracks quantity drops as worsened, sums itemized repair costs with Decimal precision, and caps suggested deduction at held deposit', () => {
    const result = buildInspectionComparison(
      {
        electricityMeter: '100.00',
        waterMeter: '50.00',
        gasMeter: '10.00',
        keysCount: 3,
        items: [
          {
            areaKey: 'AIR_CONDITIONING',
            label: '3 تكييفات شارب سبليت',
            condition: ItemCondition.GOOD,
            quantity: 3,
            room: 'الريسبشن',
            notes: null,
            sortOrder: 0,
            photos: [],
          },
          {
            areaKey: 'WALLS_PAINT',
            label: 'Walls & Paint',
            condition: ItemCondition.GOOD,
            quantity: null,
            room: null,
            notes: null,
            sortOrder: 1,
            photos: [],
          },
        ],
      },
      {
        electricityMeter: '200.00',
        waterMeter: '60.00',
        gasMeter: '15.00',
        keysCount: 3,
        items: [
          {
            areaKey: 'AIR_CONDITIONING',
            label: '3 تكييفات شارب سبليت',
            condition: ItemCondition.GOOD,
            quantity: 2,
            room: 'الريسبشن',
            estimatedRepairCost: '3500.50',
            notes: 'ريموت ووحدة ناقصة',
            sortOrder: 0,
            photos: [],
          },
          {
            areaKey: 'WALLS_PAINT',
            label: 'Walls & Paint',
            condition: ItemCondition.DAMAGED,
            quantity: null,
            room: null,
            estimatedRepairCost: '2000.25',
            notes: 'تلف دهانات',
            sortOrder: 1,
            photos: [],
          },
        ],
      },
      '4000.00',
    );

    expect(result.worsenedCount).toBe(2);
    expect(result.rows[0]?.quantityDropped).toBe(true);
    expect(result.rows[0]?.worsened).toBe(true);
    expect(result.totalEstimatedRepairCost).toBe('5500.75');
    expect(result.suggestedDeductionAmount).toBe('4000.00');
    // Custom renamed built-in item keeps landlord's exact label in both locales
    expect(result.suggestedDeductionReasonEn).toContain('3 تكييفات شارب سبليت');
    expect(result.suggestedDeductionReasonEn).toContain('Walls & Paint');
    expect(result.suggestedDeductionReasonAr).toContain('الدهانات والحوائط');
    expect(result.suggestedDeductionReasonAr).toContain('2000.25 ج.م');
  });
});
