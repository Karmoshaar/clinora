import { Injectable, Provider } from '@angular/core';
import { DateAdapter, MAT_DATE_FORMATS, MatDateFormats } from '@angular/material/core';
import { MatDatepickerIntl } from '@angular/material/datepicker';

import { normalizeDigits } from './digits';

/** Levantine month names, as the clinic's staff say them. */
export const MONTH_NAMES = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];
const DAY_NAMES = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_LETTERS = ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
const INVALID = 'invalid';

const pad = (n: number): string => String(n).padStart(2, '0');

function toIso(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Builds a local date without the two-digit-year trap of the Date constructor. */
function localDate(year: number, month: number, day: number): Date {
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month, day);
  return date;
}

function parts(iso: string): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month: month - 1, day };
}

function isRealDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const { year, month, day } = parts(iso);
  return toIso(localDate(year, month, day)) === iso;
}

/**
 * The app and the API speak yyyy-MM-dd strings. This adapter lets the Material datepicker speak
 * them too, so forms and validators never convert to Date and back (and never shift by time zone).
 * People see and type day/month/year.
 */
@Injectable()
export class IsoDateAdapter extends DateAdapter<string> {
  getYear(date: string): number {
    return parts(date).year;
  }
  getMonth(date: string): number {
    return parts(date).month;
  }
  getDate(date: string): number {
    return parts(date).day;
  }
  getDayOfWeek(date: string): number {
    const { year, month, day } = parts(date);
    return localDate(year, month, day).getDay();
  }
  getMonthNames(): string[] {
    return MONTH_NAMES;
  }
  getDateNames(): string[] {
    return Array.from({ length: 31 }, (_, i) => String(i + 1));
  }
  getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] {
    return style === 'long' ? DAY_NAMES : DAY_LETTERS;
  }
  getYearName(date: string): string {
    return String(this.getYear(date));
  }
  /** Monday, the same week the appointments view shows. */
  getFirstDayOfWeek(): number {
    return 1;
  }
  getNumDaysInMonth(date: string): number {
    const { year, month } = parts(date);
    return localDate(year, month + 1, 0).getDate();
  }
  clone(date: string): string {
    return date;
  }
  createDate(year: number, month: number, date: number): string {
    return toIso(localDate(year, month, date));
  }
  today(): string {
    return toIso(new Date());
  }

  /** Accepts 5/3/1990, 05.03.1990, 5-3-1990 and 1990-03-05, with Arabic digits too. */
  parse(value: unknown): string | null {
    if (typeof value !== 'string' || !value.trim()) return null;
    const text = normalizeDigits(value.trim());
    if (isRealDate(text)) return text;
    const match = /^(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4})$/.exec(text);
    if (!match) return INVALID;
    const iso = `${match[3]}-${pad(Number(match[2]))}-${pad(Number(match[1]))}`;
    return isRealDate(iso) ? iso : INVALID;
  }

  format(date: string, displayFormat: unknown): string {
    if (!this.isValid(date)) return '';
    const { year, month, day } = parts(date);
    if (displayFormat === 'monthYear') return `${MONTH_NAMES[month]} ${year}`;
    if (displayFormat === 'dateLabel') return `${day} ${MONTH_NAMES[month]} ${year}`;
    return `${pad(day)}/${pad(month + 1)}/${year}`;
  }

  addCalendarYears(date: string, years: number): string {
    return this.addCalendarMonths(date, years * 12);
  }
  addCalendarMonths(date: string, months: number): string {
    const { year, month, day } = parts(date);
    const last = localDate(year, month + months + 1, 0).getDate();
    return toIso(localDate(year, month + months, Math.min(day, last)));
  }
  addCalendarDays(date: string, days: number): string {
    const { year, month, day } = parts(date);
    return toIso(localDate(year, month, day + days));
  }
  toIso8601(date: string): string {
    return date;
  }
  isDateInstance(value: unknown): boolean {
    return typeof value === 'string' && (value === INVALID || isRealDate(value));
  }
  isValid(date: string): boolean {
    return isRealDate(date);
  }
  invalid(): string {
    return INVALID;
  }
  override deserialize(value: unknown): string | null {
    if (value === null || value === undefined || value === '') return null;
    return typeof value === 'string' && isRealDate(value) ? value : INVALID;
  }
}

const FORMATS: MatDateFormats = {
  parse: { dateInput: 'input' },
  display: {
    dateInput: 'input',
    monthYearLabel: 'monthYear',
    dateA11yLabel: 'dateLabel',
    monthYearA11yLabel: 'monthYear',
  },
};

function arabicIntl(): MatDatepickerIntl {
  const intl = new MatDatepickerIntl();
  intl.calendarLabel = 'التقويم';
  intl.openCalendarLabel = 'فتح التقويم';
  intl.closeCalendarLabel = 'إغلاق التقويم';
  intl.prevMonthLabel = 'الشهر السابق';
  intl.nextMonthLabel = 'الشهر التالي';
  intl.prevYearLabel = 'السنة السابقة';
  intl.nextYearLabel = 'السنة التالية';
  intl.prevMultiYearLabel = 'السنوات السابقة';
  intl.nextMultiYearLabel = 'السنوات التالية';
  intl.switchToMonthViewLabel = 'اختيار اليوم';
  intl.switchToMultiYearViewLabel = 'اختيار الشهر والسنة';
  return intl;
}

/** Add to a component's providers wherever it uses a datepicker. */
export function provideIsoDates(): Provider[] {
  return [
    { provide: DateAdapter, useClass: IsoDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: FORMATS },
    { provide: MatDatepickerIntl, useFactory: arabicIntl },
  ];
}
