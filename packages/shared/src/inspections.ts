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
 * Built-in template items dynamically follow the active locale (`ar` / `en`)
 * as long as the stored label is still one of the canonical default labels.
 * Renamed items and user-created custom items (`CUSTOM_*`) return their stored `fallbackLabel`.
 */
export function getInspectionItemLabel(
  areaKey: string,
  fallbackLabel: string,
  locale: 'ar' | 'en',
): string {
  const template = DEFAULT_INSPECTION_ITEM_BY_KEY.get(areaKey);
  if (!template) return fallbackLabel;
  const trimmed = fallbackLabel.trim();
  if (
    trimmed !== template.labelAr &&
    trimmed !== template.labelEn &&
    trimmed !== template.areaKey
  ) {
    return fallbackLabel;
  }
  return locale === 'ar' ? template.labelAr : template.labelEn;
}

export interface FurnishedInspectionPreset {
  key: string;
  labelAr: string;
  labelEn: string;
  roomAr: string;
  roomEn: string;
  defaultQuantity: number;
}

/**
 * 1-tap Egyptian furnished-unit & appliance quick-add presets for inspection drafts.
 */
export const FURNISHED_INSPECTION_PRESETS: readonly FurnishedInspectionPreset[] =
  [
    {
      key: 'PRESET_FRIDGE',
      labelAr: 'ثلاجة',
      labelEn: 'Refrigerator',
      roomAr: 'المطبخ',
      roomEn: 'Kitchen',
      defaultQuantity: 1,
    },
    {
      key: 'PRESET_WASHER',
      labelAr: 'غسالة ملابس',
      labelEn: 'Washing Machine',
      roomAr: 'الحمام',
      roomEn: 'Bathroom',
      defaultQuantity: 1,
    },
    {
      key: 'PRESET_STOVE',
      labelAr: 'بوتاجاز وفرن',
      labelEn: 'Stove & Oven',
      roomAr: 'المطبخ',
      roomEn: 'Kitchen',
      defaultQuantity: 1,
    },
    {
      key: 'PRESET_WATER_HEATER',
      labelAr: 'سخان مياه',
      labelEn: 'Water Heater',
      roomAr: 'الحمام',
      roomEn: 'Bathroom',
      defaultQuantity: 1,
    },
    {
      key: 'PRESET_MICROWAVE',
      labelAr: 'ميكروويف',
      labelEn: 'Microwave',
      roomAr: 'المطبخ',
      roomEn: 'Kitchen',
      defaultQuantity: 1,
    },
    {
      key: 'PRESET_TV',
      labelAr: 'شاشة تلفزيون',
      labelEn: 'TV Screen',
      roomAr: 'الريسبشن',
      roomEn: 'Living Room',
      defaultQuantity: 1,
    },
    {
      key: 'PRESET_LIVING_SET',
      labelAr: 'أنتريه / ركنة',
      labelEn: 'Living Room Sofa Set',
      roomAr: 'الريسبشن',
      roomEn: 'Living Room',
      defaultQuantity: 1,
    },
    {
      key: 'PRESET_BEDROOM_SET',
      labelAr: 'غرفة نوم كاملة',
      labelEn: 'Bedroom Set',
      roomAr: 'غرفة النوم 1',
      roomEn: 'Bedroom 1',
      defaultQuantity: 1,
    },
    {
      key: 'PRESET_WATER_PUMP',
      labelAr: 'موتور مياه',
      labelEn: 'Water Pump',
      roomAr: 'عام',
      roomEn: 'General',
      defaultQuantity: 1,
    },
    {
      key: 'PRESET_PREPAID_CARD',
      labelAr: 'كارت عداد الكهرباء',
      labelEn: 'Prepaid Electricity Card',
      roomAr: 'المدخل',
      roomEn: 'Entrance',
      defaultQuantity: 1,
    },
  ] as const;

export interface InspectionRoomPreset {
  key: string;
  labelAr: string;
  labelEn: string;
}

export const INSPECTION_ROOM_PRESETS: readonly InspectionRoomPreset[] = [
  { key: 'GENERAL', labelAr: 'عام', labelEn: 'General' },
  { key: 'LIVING_ROOM', labelAr: 'الريسبشن', labelEn: 'Living Room' },
  { key: 'KITCHEN', labelAr: 'المطبخ', labelEn: 'Kitchen' },
  { key: 'BATHROOM', labelAr: 'الحمام', labelEn: 'Bathroom' },
  { key: 'BEDROOM_1', labelAr: 'غرفة النوم 1', labelEn: 'Bedroom 1' },
  { key: 'BEDROOM_2', labelAr: 'غرفة النوم 2', labelEn: 'Bedroom 2' },
  { key: 'BALCONY', labelAr: 'البلكونة', labelEn: 'Balcony' },
  { key: 'ENTRANCE', labelAr: 'المدخل', labelEn: 'Entrance' },
] as const;

const ROOM_PRESET_LOOKUP = new Map<string, InspectionRoomPreset>();
for (const room of INSPECTION_ROOM_PRESETS) {
  ROOM_PRESET_LOOKUP.set(room.key, room);
  ROOM_PRESET_LOOKUP.set(room.labelAr, room);
  ROOM_PRESET_LOOKUP.set(room.labelEn, room);
}

/**
 * Localizes a room tag if it matches one of the standard room presets;
 * otherwise returns the landlord's custom room name as-is.
 */
export function getInspectionRoomLabel(
  room: string | null | undefined,
  locale: 'ar' | 'en',
): string | null {
  if (!room) return null;
  const trimmed = room.trim();
  if (!trimmed) return null;
  const preset = ROOM_PRESET_LOOKUP.get(trimmed);
  if (!preset) return trimmed;
  return locale === 'ar' ? preset.labelAr : preset.labelEn;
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
