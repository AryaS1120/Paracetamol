/**
 * Clean up common typos, missing spaces between numbers and units, and
 * singular/plural mismatches on medicine schedule and dosage lines without
 * ever changing the medicine name or inventing medical instructions.
 */
export function formatMedicineLineText(raw: string): string {
  let text = (raw || '').trim();
  if (!text) return '';

  // Fix common typo "daya" -> "day" / "days" (e.g. "For 2daya a week" -> "For 2 days a week")
  text = text.replace(/(\d+)\s*daya\b/gi, (_m, n: string) =>
    Number(n) === 1 ? `${n} day` : `${n} days`,
  );
  text = text.replace(/\bdaya\b/gi, 'days');

  // Insert missing space between digits and common duration or dosage units
  text = text.replace(
    /(\d)(days?|weeks?|wks?|months?|mos?|hours?|hrs?|mins?|minutes?|mg|mcg|ml|g|iu|tablets?|tabs?|capsules?|caps?|puffs?|drops?)\b/gi,
    '$1 $2',
  );

  // Normalize IU casing when preceded by a digit
  text = text.replace(/(\d)\s+iu\b/gi, '$1 IU');

  // Fix singular/plural mismatch for numeric counts
  text = text.replace(/\b1\s+(days|weeks|months|hours|minutes|tablets|capsules|puffs|drops)\b/gi, (_m, unit: string) => {
    const singular = unit.toLowerCase().slice(0, -1);
    return `1 ${singular}`;
  });
  text = text.replace(
    /\b([2-9]|[1-9]\d+)\s+(day|week|month|tablet|capsule|puff|drop)\b/gi,
    (_m, n: string, unit: string) => `${n} ${unit.toLowerCase()}s`,
  );

  // Clean spacing around commas, middle dots, and extra whitespace
  text = text
    .replace(/\s*,\s*/g, ', ')
    .replace(/\s*·\s*/g, ' · ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return text;
}
