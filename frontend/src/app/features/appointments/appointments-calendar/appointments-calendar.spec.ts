import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { AuthService, Capability, Role, hasCapability } from '@core/auth';
import { LookupsApi } from '@core/lookups';
import { AppointmentsApi } from '../appointments-api';
import { Appointment } from '../appointments.models';
import { todayIso } from '../appointments.time';
import { AppointmentsCalendar } from './appointments-calendar';

const DOCTORS = [
  { id: 1, fullName: 'رنا الخطيب' },
  { id: 2, fullName: 'عمر السيد' },
];

const ROWS: Appointment[] = [
  {
    id: 1,
    patientId: 1,
    patientName: 'سامر حداد',
    doctorId: 1,
    doctorName: 'رنا الخطيب',
    date: todayIso(),
    startTime: '10:30',
    endTime: '11:30',
    status: 'CheckedIn',
    note: 'علاج عصب',
  },
  {
    id: 2,
    patientId: 2,
    patientName: 'نور الهدى الشامي',
    doctorId: 2,
    doctorName: 'عمر السيد',
    date: todayIso(),
    startTime: '09:00',
    endTime: '09:30',
    status: 'Scheduled',
    note: null,
  },
];

function setup(role: Role, list = vi.fn().mockReturnValue(of(ROWS)), fullName = 'ليان مراد') {
  const api = { list } as unknown as AppointmentsApi;
  TestBed.configureTestingModule({
    providers: [
      { provide: AppointmentsApi, useValue: api },
      { provide: LookupsApi, useValue: { doctors: () => of(DOCTORS) } },
      {
        provide: AuthService,
        useValue: {
          role: () => role,
          fullName: () => fullName,
          can: (c: Capability) => hasCapability(role, c),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(AppointmentsCalendar);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, list };
}

describe('AppointmentsCalendar', () => {
  it('draws a column per doctor and a block per appointment', () => {
    const { el } = setup('Receptionist');
    expect(el.querySelectorAll('.doctor-head').length).toBe(2);
    expect(el.querySelectorAll('button.appt').length).toBe(2);
    expect(el.textContent).toContain('سامر حداد');
  });

  it('announces the patients waiting in the clinic', () => {
    const { el } = setup('Receptionist');
    expect(el.querySelector('.waiting')?.textContent).toContain('ينتظر في العيادة');
  });

  it('lets reception book from the page and from an empty slot, but not a doctor', () => {
    const reception = setup('Receptionist');
    expect(reception.el.textContent).toContain('حجز موعد');
    expect(reception.el.querySelectorAll('button.slot').length).toBeGreaterThan(0);

    TestBed.resetTestingModule();

    const doctor = setup('Doctor', undefined, 'رنا الخطيب');
    expect(doctor.el.textContent).not.toContain('حجز موعد');
    expect(doctor.el.querySelectorAll('button.slot').length).toBe(0);
  });

  it('shows a doctor only their own column and no doctor filter', () => {
    const { el } = setup('Doctor', undefined, 'رنا الخطيب');
    expect(el.querySelectorAll('.doctor-head').length).toBe(1);
    expect(el.querySelector('.doctor-filter')).toBeNull();
  });

  it('shows the server message on error and retries', () => {
    const list = vi
      .fn()
      .mockReturnValueOnce(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 403,
              error: { detail: 'لا تملك صلاحية عرض المواعيد.' },
            }),
        ),
      )
      .mockReturnValueOnce(of(ROWS));
    const { fixture, el } = setup('Receptionist', list);

    expect(el.querySelector('[role=alert]')?.textContent).toContain('لا تملك صلاحية عرض المواعيد.');
    el.querySelector<HTMLButtonElement>('.error-box button')!.click();
    fixture.detectChanges();

    expect(list).toHaveBeenCalledTimes(2);
    expect(el.textContent).toContain('سامر حداد');
  });

  it('asks the API for the seven days when the week view is chosen', () => {
    const { fixture, list } = setup('Receptionist');
    fixture.componentInstance.setView('week');
    const query = list.mock.calls.at(-1)![0];
    expect(query.from < query.to).toBe(true);
    const days = fixture.componentInstance.days();
    expect(days).toHaveLength(7);
    expect(query.from).toBe(days[0]);
    expect(query.to).toBe(days[6]);
  });

  it('invites reception to book when the day is empty', () => {
    const { el } = setup('Receptionist', vi.fn().mockReturnValue(of([])));
    expect(el.querySelector('.empty-hint')?.textContent).toContain('حجز موعد');
  });

  it('does not draw cancelled or no-show appointments, so their slot is free', () => {
    const rows: Appointment[] = [
      { ...ROWS[0], status: 'Cancelled' },
      { ...ROWS[1], status: 'NoShow' },
    ];
    const { el } = setup('Receptionist', vi.fn().mockReturnValue(of(rows)));
    expect(el.querySelectorAll('button.appt').length).toBe(0);
    expect(el.querySelector('.empty-hint')).not.toBeNull();
  });

  it('keeps the same blocks on screen while reloading, and blocks clicks meanwhile', () => {
    const next$ = new Subject<Appointment[]>();
    const list = vi.fn().mockReturnValueOnce(of(ROWS)).mockReturnValueOnce(next$);
    const { fixture, el } = setup('Receptionist', list);
    const block = el.querySelector('button.appt')!;

    fixture.componentInstance.load();
    fixture.detectChanges();

    const wrapper = el.querySelector('.refreshable')!;
    expect(wrapper.classList).toContain('refreshing');
    expect(wrapper.hasAttribute('inert')).toBe(true);
    expect(el.querySelector('.skeleton-list')).toBeNull();
    expect(el.querySelector('button.appt')).toBe(block);

    next$.next(ROWS.map((a) => ({ ...a })));
    fixture.detectChanges();
    expect(wrapper.classList).not.toContain('refreshing');
    expect(el.querySelector('button.appt')).toBe(block);
  });

  it('does not claim the day is empty while it is still loading', () => {
    const next$ = new Subject<Appointment[]>();
    const list = vi.fn().mockReturnValueOnce(of([])).mockReturnValueOnce(next$);
    const { fixture, el } = setup('Receptionist', list);

    fixture.componentInstance.load();
    fixture.detectChanges();

    expect(el.querySelector('.empty-hint')).toBeNull();
  });

  it('marks only the appointment that just changed, and forgets it on navigation', () => {
    const { fixture, el } = setup('Receptionist');
    fixture.componentInstance.highlightId.set(1);
    fixture.detectChanges();
    const marked = el.querySelectorAll('button.appt.changed');
    expect(marked.length).toBe(1);
    expect(marked[0].textContent).toContain('سامر حداد');

    fixture.componentInstance.shift(1);
    fixture.detectChanges();
    expect(fixture.componentInstance.highlightId()).toBeNull();
  });

  it('does not show the previous day queue while the next day is loading', () => {
    const next$ = new Subject<Appointment[]>();
    const list = vi.fn().mockReturnValueOnce(of(ROWS)).mockReturnValueOnce(next$);
    const { fixture, el } = setup('Receptionist', list);
    expect(el.querySelector('.waiting')).not.toBeNull();

    fixture.componentInstance.shift(1);
    fixture.detectChanges();

    expect(el.querySelector('.waiting')).toBeNull();
  });
});
