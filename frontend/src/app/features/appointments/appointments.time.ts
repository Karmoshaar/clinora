/** Clinic day shown in the calendar: 09:00 to 15:00 in half-hour slots. */
export const DAY_START_HOUR = 9;
export const SLOT_MINUTES = 30;
export const SLOT_COUNT = 12;

export function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIso(now = new Date()): string {
  return toIsoDate(now);
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return toIsoDate(new Date(y, m - 1, d + days));
}

/** Index of the half-hour slot a HH:mm time falls on (09:00 is 0). */
export function slotIndex(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h - DAY_START_HOUR) * (60 / SLOT_MINUTES) + m / SLOT_MINUTES;
}

export function slotTime(index: number): string {
  const minutes = DAY_START_HOUR * 60 + index * SLOT_MINUTES;
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Start times a user can pick (09:00 ... 14:30) and end times (09:30 ... 15:00). */
export const START_TIMES: string[] = Array.from({ length: SLOT_COUNT }, (_, i) => slotTime(i));
export const END_TIMES: string[] = Array.from({ length: SLOT_COUNT }, (_, i) => slotTime(i + 1));

const DAY_NAMES = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export function dayName(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return DAY_NAMES[new Date(y, m - 1, d).getDay()];
}

/** Monday-based week of the given day: seven ISO dates. */
export function weekDays(iso: string): string[] {
  const [y, m, d] = iso.split('-').map(Number);
  const offset = (new Date(y, m - 1, d).getDay() + 6) % 7;
  const monday = addDays(iso, -offset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}
