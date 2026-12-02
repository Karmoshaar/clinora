import { TestBed } from '@angular/core/testing';
import { DateAdapter } from '@angular/material/core';

import { provideIsoDates } from './iso-date-adapter';

function adapter(): DateAdapter<string> {
  TestBed.configureTestingModule({ providers: provideIsoDates() });
  return TestBed.inject(DateAdapter) as DateAdapter<string>;
}

describe('IsoDateAdapter', () => {
  it('reads day/month/year the way people type it, and keeps ISO strings', () => {
    const a = adapter();
    expect(a.parse('5/3/1990', 'input')).toBe('1990-03-05');
    expect(a.parse('05.03.1990', 'input')).toBe('1990-03-05');
    expect(a.parse('1990-03-05', 'input')).toBe('1990-03-05');
    expect(a.parse('٥/٣/١٩٩٠', 'input')).toBe('1990-03-05');
    expect(a.format('1990-03-05', 'input')).toBe('05/03/1990');
  });

  it('rejects dates that do not exist, and half-typed text', () => {
    const a = adapter();
    for (const text of ['31/2/2026', '2/13/2026', '5/3', 'غداً']) {
      expect(a.isValid(a.parse(text, 'input')!), text).toBe(false);
    }
    expect(a.parse('', 'input')).toBeNull();
  });

  it('does calendar arithmetic without rolling into the following month', () => {
    const a = adapter();
    expect(a.addCalendarMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(a.addCalendarDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(a.addCalendarYears('2024-02-29', 1)).toBe('2025-02-28');
  });

  it('starts the week on Monday and names months in Levantine Arabic', () => {
    const a = adapter();
    expect(a.getFirstDayOfWeek()).toBe(1);
    expect(a.format('2026-12-02', 'monthYear')).toBe('كانون الأول 2026');
  });
});
