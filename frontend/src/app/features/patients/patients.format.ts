export function calculateAgeYears(birthDateIso: string, today = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDateIso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  let age = today.getFullYear() - year;
  const currentMonth = today.getMonth() + 1;
  if (currentMonth < month || (currentMonth === month && today.getDate() < day)) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function formatAge(birthDate: string): string {
  const years = calculateAgeYears(birthDate);
  if (years === null) return '—';
  return years === 0 ? 'أقل من سنة' : `${years} سنة`;
}

/** First letters of the first two names, for the avatar circle. */
export function initials(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('');
}
