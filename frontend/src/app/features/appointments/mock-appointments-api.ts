import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of, switchMap, throwError, timer } from 'rxjs';

import { AuthService } from '@core/auth';
import { MOCK_DOCTORS } from '@core/lookups';
import { PatientsApi } from '@features/patients';
import { AppointmentsApi } from './appointments-api';
import {
  ACTIVE_STATUSES,
  Appointment,
  AppointmentsQuery,
  AppointmentStatus,
  AppointmentUpsertRequest,
} from './appointments.models';
import { addDays, slotIndex, todayIso } from './appointments.time';

const MOCK_DELAY_MS = 300;

/** Status moves the server accepts, as in the SRS lifecycle. */
const ALLOWED_MOVES: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  Scheduled: ['CheckedIn', 'NoShow', 'Cancelled'],
  CheckedIn: ['InProgress', 'Cancelled'],
  InProgress: ['Completed'],
  Completed: [],
  Cancelled: [],
  NoShow: [],
};

function problem(status: number, detail: string): HttpErrorResponse {
  return new HttpErrorResponse({ status, statusText: 'Error', error: { detail } });
}

/** Fictional appointments around today, so the demo always has something to show. */
function seed(): Appointment[] {
  const today = todayIso();
  const tomorrow = addDays(today, 1);
  const row = (
    id: number,
    patientId: number,
    patientName: string,
    doctorId: number,
    date: string,
    startTime: string,
    endTime: string,
    status: AppointmentStatus,
    note: string,
  ): Appointment => ({
    id,
    patientId,
    patientName,
    doctorId,
    doctorName: MOCK_DOCTORS.find((d) => d.id === doctorId)!.fullName,
    date,
    startTime,
    endTime,
    status,
    note,
  });
  return [
    row(1, 3, 'كريم المنصور', 1, today, '09:00', '10:00', 'Completed', 'تنظيف'),
    row(2, 1, 'سامر حداد', 1, today, '10:30', '11:30', 'InProgress', 'علاج عصب'),
    row(3, 2, 'نور الهدى الشامي', 1, today, '11:30', '12:30', 'CheckedIn', 'معاينة'),
    row(4, 4, 'سارة العلي', 1, today, '12:30', '13:30', 'Scheduled', 'حشوة'),
    row(5, 5, 'طارق النجار', 2, today, '09:30', '10:30', 'Completed', 'قلع'),
    row(6, 12, 'هبة الزعبي', 2, today, '11:00', '12:00', 'CheckedIn', 'معاينة'),
    row(7, 8, 'لينا درويش', 3, today, '10:00', '11:30', 'CheckedIn', 'تقويم'),
    row(8, 9, 'وسيم الصباغ', 3, today, '13:00', '14:00', 'Scheduled', 'معاينة'),
    row(9, 6, 'ديمة خوري', 2, tomorrow, '09:00', '10:00', 'Scheduled', 'تنظيف'),
    row(10, 10, 'مها عبد الله', 1, tomorrow, '10:00', '11:00', 'Scheduled', 'معاينة'),
  ];
}

@Injectable()
export class MockAppointmentsApi extends AppointmentsApi {
  private readonly auth = inject(AuthService);
  private readonly patientsApi = inject(PatientsApi);
  private appointments = seed();
  private nextId = this.appointments.length + 1;

  list({ from, to, doctorId }: AppointmentsQuery): Observable<Appointment[]> {
    return timer(MOCK_DELAY_MS).pipe(
      switchMap(() => {
        const mine = this.auth.can('appointments.view_all') ? null : this.auth.fullName();
        const items = this.appointments
          .filter((a) => a.date >= from && a.date <= to)
          .filter((a) => !doctorId || a.doctorId === doctorId)
          .filter((a) => !mine || a.doctorName === mine)
          .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
          .map((a) => ({ ...a }));
        return of(items);
      }),
    );
  }

  create(payload: AppointmentUpsertRequest): Observable<Appointment> {
    return timer(MOCK_DELAY_MS).pipe(
      switchMap(() => this.resolveNames(payload)),
      switchMap((names) => {
        const clash = this.findClash(payload, null);
        if (clash) return throwError(() => clash);
        const created: Appointment = {
          id: this.nextId++,
          ...payload,
          ...names,
          status: 'Scheduled',
        };
        this.appointments = [...this.appointments, created];
        return of({ ...created });
      }),
    );
  }

  update(id: number, payload: AppointmentUpsertRequest): Observable<Appointment> {
    return timer(MOCK_DELAY_MS).pipe(
      switchMap(() => this.resolveNames(payload)),
      switchMap((names) => {
        const current = this.appointments.find((a) => a.id === id);
        if (!current) return throwError(() => problem(404, 'الموعد غير موجود.'));
        if (current.status !== 'Scheduled') {
          return throwError(() => problem(409, 'لا يمكن تعديل موعد بعد تسجيل الحضور.'));
        }
        const clash = this.findClash(payload, id);
        if (clash) return throwError(() => clash);
        const updated: Appointment = { ...current, ...payload, ...names };
        this.appointments = this.appointments.map((a) => (a.id === id ? updated : a));
        return of({ ...updated });
      }),
    );
  }

  changeStatus(id: number, status: AppointmentStatus): Observable<Appointment> {
    return timer(MOCK_DELAY_MS).pipe(
      switchMap(() => {
        const current = this.appointments.find((a) => a.id === id);
        if (!current) return throwError(() => problem(404, 'الموعد غير موجود.'));
        if (!ALLOWED_MOVES[current.status].includes(status)) {
          return throwError(() =>
            problem(409, 'لا يمكن نقل الموعد من هذه الحالة إلى الحالة المطلوبة.'),
          );
        }
        const updated = { ...current, status };
        this.appointments = this.appointments.map((a) => (a.id === id ? updated : a));
        return of({ ...updated });
      }),
    );
  }

  /** Names come from the server in the real API. The mock looks them up. */
  private resolveNames(
    payload: AppointmentUpsertRequest,
  ): Observable<{ patientName: string; doctorName: string }> {
    const doctor = MOCK_DOCTORS.find((d) => d.id === payload.doctorId);
    if (!doctor) return throwError(() => problem(400, 'اختر طبيباً من القائمة.'));
    return this.patientsApi.list({ q: '', page: 1, size: 1000 }).pipe(
      switchMap((page) => {
        const patient = page.items.find((p) => p.id === payload.patientId);
        if (!patient) return throwError(() => problem(400, 'اختر مريضاً مسجلاً من القائمة.'));
        return of({ patientName: patient.fullName, doctorName: doctor.fullName });
      }),
    );
  }

  private findClash(payload: AppointmentUpsertRequest, ignoreId: number | null) {
    const start = slotIndex(payload.startTime);
    const end = slotIndex(payload.endTime);
    const clash = this.appointments.find(
      (a) =>
        a.id !== ignoreId &&
        ACTIVE_STATUSES.includes(a.status) &&
        a.date === payload.date &&
        (a.doctorId === payload.doctorId || a.patientId === payload.patientId) &&
        start < slotIndex(a.endTime) &&
        end > slotIndex(a.startTime),
    );
    if (!clash) return null;
    return problem(
      409,
      clash.doctorId === payload.doctorId
        ? `يوجد موعد متداخل للطبيب بين ${clash.startTime} و${clash.endTime}. اختر وقتاً آخر.`
        : `للمريض موعد متداخل بين ${clash.startTime} و${clash.endTime}. اختر وقتاً آخر.`,
    );
  }
}
