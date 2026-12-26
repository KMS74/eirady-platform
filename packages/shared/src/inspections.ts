import { ItemCondition, type ItemCondition as ItemConditionValue } from './enums';

export interface DefaultInspectionTemplateItem {
  areaKey: string;
  labelAr: string;
  labelEn: string;
  sortOrder: number;
}

/**
 * Canonical 9-item Egyptian rental handover checklist template seeded on new MOVE_IN inspections.
 */
export const DEFAULT_INSPECTION_ITEMS: readonly DefaultInspectionTemplateItem[] =
  [
    {
      areaKey: 'WALLS_PAINT',
      labelAr: 'الدهانات والحوائط',
      labelEn: 'Walls & Paint',
      sortOrder: 0,
    },
    {
      areaKey: 'FLOORING',
      labelAr: 'الأرضيات والسيراميك',
      labelEn: 'Flooring & Tiles',
      sortOrder: 1,
    },
    {
      areaKey: 'DOORS_WINDOWS',
      labelAr: 'الأبواب والشبابيك',
      labelEn: 'Doors & Windows',
      sortOrder: 2,
    },
    {
      areaKey: 'BATHROOM_PLUMBING',
      labelAr: 'الحمامات والسباكة',
      labelEn: 'Bathrooms & Plumbing',
      sortOrder: 3,
    },
    {
      areaKey: 'KITCHEN',
      labelAr: 'المطبخ',
      labelEn: 'Kitchen',
      sortOrder: 4,
    },
    {
      areaKey: 'ELECTRICAL_LIGHTING',
      labelAr: 'الكهرباء والإضاءة',
      labelEn: 'Electrical & Lighting',
      sortOrder: 5,
    },
    {
      areaKey: 'AIR_CONDITIONING',
      labelAr: 'التكييفات',
      labelEn: 'Air Conditioning',
      sortOrder: 6,
    },
    {
      areaKey: 'APPLIANCES_FURNITURE',
      labelAr: 'الأجهزة والفرش',
      labelEn: 'Appliances & Furniture',
      sortOrder: 7,
    },
    {
      areaKey: 'KEYS_LOCKS',
      labelAr: 'المفاتيح والأقفال',
      labelEn: 'Keys & Locks',
      sortOrder: 8,
    },
  ] as const;

const DEFAULT_INSPECTION_ITEM_BY_KEY = new Map<
  string,
  DefaultInspectionTemplateItem
>(DEFAULT_INSPECTION_ITEMS.map((item) => [item.areaKey, item]));

/**
 * Resolves the display label of an inspection item for the active UI locale.
 * Built-in template items dynamically follow the active locale (`ar` / `en`),
 * even if the inspection was created while the account used the other language.
 * User-created custom items (`CUSTOM_*`) return their stored `fallbackLabel`.
 */
export function getInspectionItemLabel(
  areaKey: string,
  fallbackLabel: string,
  locale: 'ar' | 'en',
): string {
  const template = DEFAULT_INSPECTION_ITEM_BY_KEY.get(areaKey);
  if (!template) return fallbackLabel;
  return locale === 'ar' ? template.labelAr : template.labelEn;
}

/**
 * Condition severity rank (higher = worse). NOT_APPLICABLE is excluded from worsening checks.
 */
export const ITEM_CONDITION_SEVERITY: Record<ItemConditionValue, number | null> = {
  [ItemCondition.GOOD]: 0,
  [ItemCondition.FAIR]: 1,
  [ItemCondition.DAMAGED]: 2,
  [ItemCondition.MISSING]: 3,
  [ItemCondition.NOT_APPLICABLE]: null,
};

/**
 * Returns true if an item's condition deteriorated between move-in and move-out
 * (or appeared as DAMAGED/MISSING on move-out when not recorded on move-in).
 */
export function isConditionWorsened(
  moveIn: ItemConditionValue | null,
  moveOut: ItemConditionValue | null,
): boolean {
  if (!moveOut) return false;
  const outRank = ITEM_CONDITION_SEVERITY[moveOut];
  if (outRank === null) return false;

  if (!moveIn) {
    return (
      moveOut === ItemCondition.DAMAGED || moveOut === ItemCondition.MISSING
    );
  }

  const inRank = ITEM_CONDITION_SEVERITY[moveIn];
  if (inRank === null) {
    return (
      moveOut === ItemCondition.DAMAGED || moveOut === ItemCondition.MISSING
    );
  }

  return outRank > inRank;
}
