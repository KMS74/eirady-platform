export interface NormalizedDuplicateUnitNumbers {
  normalized: string[];
  duplicatesInBatch: string[];
  hasEmpty: boolean;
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

