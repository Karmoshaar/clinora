import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';

import { AuthService } from '@core/auth';
import { PatientsApi } from '@features/patients';
import { MockAppointmentsApi } from './mock-appointments-api';
import { addDays, todayIso } from './appointments.time';

function setup(canViewAll = true, fullName = 'ليان مراد') {
  TestBed.configureTestingModule({
    providers: [
      MockAppointmentsApi,
      {
        provide: AuthService,
        useValue: { can: () => canViewAll, fullName: () => fullName },
      },
      {
        provide: PatientsApi,
        useValue: {
          list: () =>
            of({
              items: [
                { id: 7, fullName: 'باسل الحسن', phone: '0933678907' },
                { id: 3, fullName: 'كريم المنصور', phone: '0955234503' },
              ],
              total: 2,
            }),
        },
      },
    ],
  });
  return TestBed.inject(MockAppointmentsApi);
}

const today = todayIso();
const body = (over = {}) => ({
  patientId: 7,
  doctorId: 1,
  date: today,
  startTime: '14:00',
  endTime: '14:30',
  note: null,
  ...over,
});

async function failure(promise: Promise<unknown>): Promise<HttpErrorResponse> {
  try {
    await promise;
  } catch (err) {
    return err as HttpErrorResponse;
  }
  throw new Error('expected the request to fail');
}

describe('MockAppointmentsApi', () => {
  it('lists the appointments of a day for every doctor', async () => {
    const api = setup();
    const items = await firstValueFrom(api.list({ from: today, to: today }));
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((a) => a.date === today)).toBe(true);
  });

  it('shows a doctor only their own appointments', async () => {
    const api = setup(false, 'رنا الخطيب');
    const items = await firstValueFrom(api.list({ from: today, to: addDays(today, 1) }));
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((a) => a.doctorName === 'رنا الخطيب')).toBe(true);
  });

  it('books a free slot as Scheduled', async () => {
    const api = setup();
    const created = await firstValueFrom(api.create(body()));
    expect(created.status).toBe('Scheduled');
    expect(created.patientName).toBe('باسل الحسن');
  });

  it('answers 409 with a readable message when the doctor is already booked', async () => {
    const api = setup();
    const err = await failure(
      firstValueFrom(api.create(body({ startTime: '10:30', endTime: '11:00' }))),
    );
    expect(err.status).toBe(409);
    expect(err.error.detail).toContain('موعد متداخل للطبيب');
  });

  it('answers 409 when the same patient is booked elsewhere at that time', async () => {
    const api = setup();
    const err = await failure(
      firstValueFrom(
        api.create(body({ patientId: 3, doctorId: 3, startTime: '09:00', endTime: '09:30' })),
      ),
    );
    expect(err.status).toBe(409);
    expect(err.error.detail).toContain('للمريض موعد متداخل');
  });

  it('follows the lifecycle step by step and refuses a skipped step', async () => {
    const api = setup();
    const created = await firstValueFrom(api.create(body()));

    const skip = await failure(firstValueFrom(api.changeStatus(created.id, 'InProgress')));
    expect(skip.status).toBe(409);

    const checkedIn = await firstValueFrom(api.changeStatus(created.id, 'CheckedIn'));
    expect(checkedIn.status).toBe('CheckedIn');
    const started = await firstValueFrom(api.changeStatus(created.id, 'InProgress'));
    expect(started.status).toBe('InProgress');
  });

  it('frees the slot after a cancellation', async () => {
    const api = setup();
    const created = await firstValueFrom(api.create(body()));
    await firstValueFrom(api.changeStatus(created.id, 'Cancelled'));
    const again = await firstValueFrom(api.create(body()));
    expect(again.status).toBe('Scheduled');
  });

  it('refuses to edit an appointment after check-in', async () => {
    const api = setup();
    const created = await firstValueFrom(api.create(body()));
    await firstValueFrom(api.changeStatus(created.id, 'CheckedIn'));
    const err = await failure(
      firstValueFrom(api.update(created.id, body({ startTime: '14:30', endTime: '15:00' }))),
    );
    expect(err.status).toBe(409);
  });
});
