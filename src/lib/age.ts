export const DEFAULT_LEGAL_DRINKING_AGE = 21;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseIsoDateParts(dobIsoDate: string): {
  year: number;
  month: number;
  day: number;
} {
  const match = ISO_DATE_PATTERN.exec(dobIsoDate.trim());
  if (!match) {
    throw new Error(`Invalid date of birth format: "${dobIsoDate}"`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Invalid calendar date: "${dobIsoDate}"`);
  }

  const candidate = new Date(Date.UTC(year, month - 1, day));
  candidate.setUTCFullYear(year);

  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() + 1 !== month ||
    candidate.getUTCDate() !== day
  ) {
    throw new Error(`Non-existent calendar date: "${dobIsoDate}"`);
  }

  return { year, month, day };
}

export function calculateAge(
  dobIsoDate: string,
  asOfDate: Date = new Date()
): number {
  if (Number.isNaN(asOfDate.getTime())) {
    throw new Error("Invalid reference date");
  }

  const { year, month, day } = parseIsoDateParts(dobIsoDate);
  const refYear = asOfDate.getUTCFullYear();
  const refMonth = asOfDate.getUTCMonth() + 1;
  const refDay = asOfDate.getUTCDate();

  const isFuture =
    year > refYear ||
    (year === refYear && (month > refMonth || (month === refMonth && day > refDay)));

  if (isFuture) {
    throw new Error("Date of birth cannot be in the future");
  }

  let age = refYear - year;
  if (refMonth < month || (refMonth === month && refDay < day)) {
    age -= 1;
  }

  return age;
}

export function isLegalDrinkingAge(
  dobIsoDate: string,
  minAge: number,
  asOfDate: Date = new Date()
): boolean {
  if (!Number.isFinite(minAge) || minAge < 0) {
    return false;
  }

  try {
    return calculateAge(dobIsoDate, asOfDate) >= minAge;
  } catch {
    return false;
  }
}
