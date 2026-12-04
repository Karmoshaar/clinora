import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService, Capability, Role, hasCapability } from '@core/auth';
import { LookupsApi } from '@core/lookups';
import { Appointment, AppointmentsApi, todayIso } from '@features/appointments';
import { Dashboard, duration } from './dashboard';
import { DashboardApi, DashboardSummary } from './dashboard-api';

const DOCTORS = [
  { id: 1, fullName: 'رنا الخطيب' },
  { id: 2, fullName: 'عمر السيد' },
];

const row = (id: number, status: Appointment['status'], doctorId = 1): Appointment => ({
  id,
  patientId: id,
  patientName: `مريض ${id}`,
  doctorId,
  doctorName: DOCTORS[doctorId - 1].fullName,
  date: todayIso(),
  startTime: '10:00',
  endTime: '10:30',
  status,
  note: null,
});

const ROWS = [row(1, 'CheckedIn'), row(2, 'Completed', 2), row(3, 'Cancelled')];

const MONEY: DashboardSummary = {
  revenueToday: 640,
  revenueMonth: 8450,
  outstanding: 400,
  unpaidInvoices: [
    { id: 1, code: 'INV-1', patientName: 'سامر', total: 100, paid: 20, remaining: 80 },
  ],
};

function setup(role: Role, summary = of(MONEY), rows = ROWS, fullName = 'ليان مراد') {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AppointmentsApi, useValue: { list: () => of(rows) } },
      { provide: DashboardApi, useValue: { summary: () => summary } },
      {
        provide: LookupsApi,
        useValue: { doctors: () => of(DOCTORS), medicalConditions: () => of([]) },
      },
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
  const fixture = TestBed.createComponent(Dashboard);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('Dashboard', () => {
  it('greets by first name and shows the day without cancelled appointments', () => {
    const { el } = setup('Receptionist');
    expect(el.querySelector('.hero h2')?.textContent).toContain('ليان');
    expect(el.querySelectorAll('app-today-board .block').length).toBe(2);
    expect(el.querySelector('.stats')?.textContent).toContain('مواعيد اليوم');
  });

  it("shows the server's money figures and the unpaid invoices", () => {
    const { el } = setup('Receptionist');
    const text = el.textContent!;
    expect(text).toContain('$640');
    expect(el.querySelector('.stats small .num')?.textContent).toBe('$8,450');
    expect(text).toContain('INV-1');
    expect(text).toContain('$80');
  });

  it('shows no money tiles when the server sends none, and a doctor only their lane', () => {
    const own: DashboardSummary = { myVisitsThisMonth: 42, unpaidInvoices: [] };
    const { el } = setup('Doctor', of(own), ROWS, 'رنا الخطيب');
    const stats = el.querySelector('.stats')!.textContent!;
    expect(stats).toContain('مواعيدي اليوم');
    expect(stats).toContain('زياراتي هذا الشهر');
    expect(stats).not.toContain('إيراد');
    expect(el.querySelectorAll('app-today-board .doctor').length).toBe(1);
    expect(el.textContent).not.toContain('حجز موعد');
  });

  it('names who is next in the waiting room', () => {
    const { el } = setup('Receptionist');
    expect(el.querySelector('.next h2')?.textContent).toContain('مريض 1');
  });

  it('says so when there are no appointments today', () => {
    const { el } = setup('Receptionist', of(MONEY), []);
    expect(el.querySelector('.quiet')?.textContent).toContain('لا مواعيد اليوم');
    expect(el.querySelector('app-today-board')).toBeNull();
  });

  it("shows the server's message when loading fails", () => {
    const failure = throwError(
      () => new HttpErrorResponse({ status: 403, error: { detail: 'لا تملك صلاحية العرض.' } }),
    );
    const { el } = setup('Receptionist', failure);
    expect(el.querySelector('[role=alert]')?.textContent).toContain('لا تملك صلاحية العرض.');
  });

  it('writes long waits in hours, not hundreds of minutes', () => {
    expect(duration(25)).toBe('25 د');
    expect(duration(120)).toBe('2 س');
    expect(duration(783)).toBe('13 س 3 د');
  });
});
