/**
 * Generates conflict-free sequential unit numbers based on a source unit number.
 *
 * Examples:
 * - "101" -> ["102", "103", "104"]
 * - "A-01" -> ["A-02", "A-03"] (preserves zero-padding)
 * - "شقة 3" -> ["شقة 4", "شقة 5"]
 * - "Roof" -> ["Roof-2", "Roof-3"]
 */
export function generateNextUnitNumbers(
  baseUnitNumber: string,
  count: number,
  taken?: ReadonlySet<string>,
): string[] {
  const safeCount = Math.max(0, Math.min(50, Math.floor(count)));
  if (safeCount === 0) {
    return [];
  }

  const trimmedBase = baseUnitNumber.trim();
  const used = new Set<string>(taken ?? []);
  if (trimmedBase.length > 0) {
    used.add(trimmedBase);
  }

  const trailingDigitsMatch = /^(.*?)(\d+)$/.exec(trimmedBase);
  const results: string[] = [];

  if (
    trailingDigitsMatch &&
    trailingDigitsMatch[1] !== undefined &&
    trailingDigitsMatch[2] !== undefined
  ) {
    const prefix = trailingDigitsMatch[1];
    const digits = trailingDigitsMatch[2];
    const padLength = digits.length;
    let current = Number.parseInt(digits, 10);

    while (results.length < safeCount) {
      current += 1;
      const nextStr = String(current).padStart(padLength, '0');
      const candidate = `${prefix}${nextStr}`.slice(0, 60);
      if (!used.has(candidate)) {
        used.add(candidate);
        results.push(candidate);
      }
    }
  } else {
    const safePrefix = trimmedBase.slice(0, 54);
    let suffix = 2;

    while (results.length < safeCount) {
      const candidate = `${safePrefix}-${suffix}`.slice(0, 60);
      suffix += 1;
      if (!used.has(candidate)) {
        used.add(candidate);
        results.push(candidate);
      }
    }
  }

  return results;
}
