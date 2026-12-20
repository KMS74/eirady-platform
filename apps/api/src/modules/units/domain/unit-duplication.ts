export interface NormalizedDuplicateUnitNumbers {
  normalized: string[];
  duplicatesInBatch: string[];
  hasEmpty: boolean;
}

export interface DuplicateUnitCopyRequest {
  unitNumber: string;
  floor?: string | null;
}

export interface NormalizedDuplicateUnitCopy {
  unitNumber: string;
  floor: string | null;
}

export interface NormalizedDuplicateUnitCopies {
  normalized: NormalizedDuplicateUnitCopy[];
  duplicatesInBatch: string[];
  hasEmpty: boolean;
}

export function normalizeFloorValue(raw?: string | null): string | null {
  if (raw === null || raw === undefined) {
    return null;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeDuplicateUnitNumbers(
  rawUnitNumbers: readonly string[],
): NormalizedDuplicateUnitNumbers {
  const normalized: string[] = [];
  const seen = new Set<string>();
  const duplicatesSet = new Set<string>();
  let hasEmpty = false;

  for (const raw of rawUnitNumbers) {
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      hasEmpty = true;
      continue;
    }

    if (seen.has(trimmed)) {
      duplicatesSet.add(trimmed);
    } else {
      seen.add(trimmed);
    }

    normalized.push(trimmed);
  }

  return {
    normalized,
    duplicatesInBatch: Array.from(duplicatesSet),
    hasEmpty,
  };
}

export function normalizeDuplicateUnitCopies(input: {
  copies?: readonly DuplicateUnitCopyRequest[];
  unitNumbers?: readonly string[];
  defaultFloor: string | null;
}): NormalizedDuplicateUnitCopies {
  const entries: DuplicateUnitCopyRequest[] =
    input.copies && input.copies.length > 0
      ? [...input.copies]
      : (input.unitNumbers ?? []).map((unitNumber) => ({ unitNumber }));

  const normalized: NormalizedDuplicateUnitCopy[] = [];
  const seen = new Set<string>();
  const duplicatesSet = new Set<string>();
  let hasEmpty = false;

  for (const entry of entries) {
    const trimmedUnitNumber = entry.unitNumber.trim();
    if (trimmedUnitNumber.length === 0) {
      hasEmpty = true;
      continue;
    }

    if (seen.has(trimmedUnitNumber)) {
      duplicatesSet.add(trimmedUnitNumber);
    } else {
      seen.add(trimmedUnitNumber);
    }

    const resolvedFloor =
      entry.floor !== undefined
        ? normalizeFloorValue(entry.floor)
        : input.defaultFloor;

    normalized.push({
      unitNumber: trimmedUnitNumber,
      floor: resolvedFloor,
    });
  }

  return {
    normalized,
    duplicatesInBatch: Array.from(duplicatesSet),
    hasEmpty,
  };
}

