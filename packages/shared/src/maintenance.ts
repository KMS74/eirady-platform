import {
  ExpenseCategory,
  MaintenanceCategory,
  type ExpenseCategory as ExpenseCategoryValue,
  type MaintenanceCategory as MaintenanceCategoryValue,
} from './enums';

/**
 * Auto-maps a unit inspection item's `areaKey` to the most appropriate maintenance trade category.
 */
export function mapInspectionAreaToMaintenanceCategory(
  areaKey: string,
): MaintenanceCategoryValue {
  switch (areaKey) {
    case 'WALLS_PAINT':
      return MaintenanceCategory.PAINTING;
    case 'BATHROOM_PLUMBING':
    case 'CUSTOM_PRESET_WATER_PUMP':
      return MaintenanceCategory.PLUMBING;
    case 'ELECTRICAL_LIGHTING':
    case 'CUSTOM_PRESET_PREPAID_CARD':
      return MaintenanceCategory.ELECTRICAL;
    case 'AIR_CONDITIONING':
      return MaintenanceCategory.AC;
    case 'DOORS_WINDOWS':
    case 'KEYS_LOCKS':
      return MaintenanceCategory.CARPENTRY;
    case 'APPLIANCES_FURNITURE':
    case 'KITCHEN':
    case 'CUSTOM_PRESET_FRIDGE':
    case 'CUSTOM_PRESET_WASHER':
    case 'CUSTOM_PRESET_STOVE':
    case 'CUSTOM_PRESET_WATER_HEATER':
    case 'CUSTOM_PRESET_MICROWAVE':
    case 'CUSTOM_PRESET_TV':
    case 'CUSTOM_PRESET_LIVING_SET':
    case 'CUSTOM_PRESET_BEDROOM_SET':
      return MaintenanceCategory.APPLIANCES;
    default:
      return MaintenanceCategory.OTHER;
  }
}

/**
 * Auto-maps a maintenance category to the corresponding ExpenseCategory when creating
 * a financial expense on ticket resolution.
 */
export function mapMaintenanceCategoryToExpenseCategory(
  category: MaintenanceCategoryValue,
): ExpenseCategoryValue {
  if (category === MaintenanceCategory.CLEANING) {
    return ExpenseCategory.CLEANING;
  }
  if (category === MaintenanceCategory.OTHER) {
    return ExpenseCategory.MAINTENANCE;
  }
  return ExpenseCategory.REPAIRS;
}
