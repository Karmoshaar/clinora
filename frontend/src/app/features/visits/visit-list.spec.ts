import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AuthService, Capability, Role, hasCapability } from '@core/auth';
import { Appointment, AppointmentsApi } from '@features/appointments';
import { VisitList } from './visit-list';

const row = (id: number, status: Appointment['status'], startTime: string): Appointment => ({
  id,
  patientId: id,
  patientName: `مريض ${id}`,
  doctorId: 1,
  doctorName: 'رنا الخطيب',
  date: '2026-12-02',
  startTime,
  endTime: '15:00',
  status,
});

function setup(role: Role, rows: Appointment[]) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AppointmentsApi, useValue: { list: () => of(rows) } },
      { provide: AuthService, useValue: { can: (c: Capability) => hasCapability(role, c) } },
    ],
  });
  const fixture = TestBed.createComponent(VisitList);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const ROWS = [
  row(1, 'Completed', '09:00'),
  row(2, 'Scheduled', '09:30'),
  row(3, 'CheckedIn', '10:00'),
  row(4, 'InProgress', '11:00'),
];

describe('VisitList', () => {
  const names = (el: HTMLElement, scope: string) =>
    Array.from(el.querySelectorAll(`${scope} b`)).map((b) => b.textContent);

  it('features who is on the chair, then who waits, then who is done', () => {
    const el = setup('Doctor', ROWS);
    expect(el.querySelector('.current h2')?.textContent).toBe('مريض 4');
    expect(el.querySelector('.current .caption')?.textContent).toContain('على الكرسي الآن');
    expect(el.querySelector('.current a')?.getAttribute('href')).toBe('/visits/4');
    expect(names(el, 'section:not(.current):not(.done)')).toEqual(['مريض 3']);
    expect(names(el, '.done')).toEqual(['مريض 1']);
    expect(el.textContent).not.toContain('مريض 2');
  });

  it('features the next in line when nobody is on the chair', () => {
    const el = setup('Doctor', [row(3, 'CheckedIn', '10:00')]);
    expect(el.querySelector('.current .caption')?.textContent).toContain('التالي في الانتظار');
  });

  it('says the queue is clear when every visit is done', () => {
    const el = setup('Doctor', [row(1, 'Completed', '09:00')]);
    expect(el.querySelector('.current')).toBeNull();
    expect(el.querySelector('.clear')?.textContent).toContain('لا أحد ينتظر');
  });

  it('invites a doctor to record, and everyone else only to open', () => {
    expect(setup('Doctor', ROWS).textContent).toContain('توثيق الزيارة');
    TestBed.resetTestingModule();
    expect(setup('Receptionist', ROWS).textContent).not.toContain('توثيق الزيارة');
  });

  it('points to the appointments when there is nothing today', () => {
    const el = setup('Doctor', [row(2, 'Scheduled', '09:30')]);
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/appointments');
  });
});
