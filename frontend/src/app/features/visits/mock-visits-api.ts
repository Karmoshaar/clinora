import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, concatMap, forkJoin, map, of, switchMap, throwError, timer } from 'rxjs';

import { AuthService } from '@core/auth';
import { MOCK_MEDICAL_CONDITIONS } from '@core/lookups';
import { Appointment, AppointmentsApi } from '@features/appointments';
import { PatientsApi } from '@features/patients';
import { ToothProcedure } from '@shared/ui/tooth-chart/tooth-chart';
import { VisitsApi } from './visits-api';
import {
  ServiceItem,
  Visit,
  VisitContext,
  VisitCreateRequest,
  VisitNotes,
  VisitRecord,
} from './visits.models';

const DELAY_MS = 300;
const CONSULTATION_FEE = 20;

const SERVICES: ServiceItem[] = [
  { id: 1, name: 'حشوة ضوئية', price: 40 },
  { id: 2, name: 'علاج عصب', price: 90 },
  { id: 3, name: 'تاج خزفي', price: 150 },
  { id: 4, name: 'قلع بسيط', price: 30 },
  { id: 5, name: 'تنظيف وتلميع', price: 25 },
];

/** Visits from before today, so a patient file has something to show. */
const EARLIER_VISITS: (VisitRecord & { patientId: number })[] = [
  {
    id: 901,
    patientId: 1,
    date: '2026-09-03',
    doctorName: 'رنا الخطيب',
    diagnosis: 'تسوس في الرحى السفلية اليسرى',
    notes: 'مراجعة بعد ثلاثة أشهر.',
    items: [
      { serviceId: 1, serviceName: 'حشوة ضوئية', toothNumber: 36, quantity: 1, unitPrice: 40 },
    ],
    total: 60,
    invoiceCode: 'INV-0981',
  },
  {
    id: 902,
    patientId: 1,
    date: '2026-10-01',
    doctorName: 'عمر السيد',
    diagnosis: 'تصبغات على القواطع',
    notes: null,
    items: [
      { serviceId: 5, serviceName: 'تنظيف وتلميع', toothNumber: 11, quantity: 1, unitPrice: 25 },
    ],
    total: 45,
    invoiceCode: 'INV-1007',
  },
  {
    id: 903,
    patientId: 1,
    date: '2026-11-24',
    doctorName: 'رنا الخطيب',
    diagnosis: 'التهاب لثة خفيف',
    notes: 'العناية بالخيط يومياً.',
    items: [
      { serviceId: 5, serviceName: 'تنظيف وتلميع', toothNumber: null, quantity: 1, unitPrice: 25 },
    ],
    total: 45,
    invoiceCode: 'INV-1031',
  },
];

function problem(status: number, detail: string): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: { detail } });
}

@Injectable()
export class MockVisitsApi extends VisitsApi {
  private readonly auth = inject(AuthService);
  private readonly appointments = inject(AppointmentsApi);
  private readonly patients = inject(PatientsApi);
  private readonly visits = new Map<number, Visit & VisitRecord & { patientId: number }>();
  private nextId = 1;

  services(): Observable<ServiceItem[]> {
    return timer(DELAY_MS).pipe(map(() => SERVICES.map((s) => ({ ...s }))));
  }

  context(appointmentId: number): Observable<VisitContext> {
    return forkJoin({
      appointment: this.find(appointmentId),
      page: this.patients.list({ q: '', page: 1, size: 1000 }),
    }).pipe(
      map(({ appointment, page }) => {
        const patient = page.items.find((p) => p.id === appointment.patientId);
        const alerts = MOCK_MEDICAL_CONDITIONS.filter((c) =>
          patient?.conditions.includes(c.id),
        ).map((c) => ({ type: c.type, name: c.nameAr }));
        return {
          appointmentId,
          patientName: appointment.patientName,
          doctorName: appointment.doctorName,
          date: appointment.date,
          startTime: appointment.startTime,
          canRecord: appointment.status === 'CheckedIn' || appointment.status === 'InProgress',
          isOwnDoctor:
            this.auth.can('visits.manage') && appointment.doctorName === this.auth.fullName(),
          consultationFee: CONSULTATION_FEE,
          alerts,
          history: this.historyOf(appointment.patientId),
          visit: this.visits.get(appointmentId) ?? null,
        };
      }),
    );
  }

  create(payload: VisitCreateRequest): Observable<Visit> {
    return this.find(payload.appointmentId).pipe(
      switchMap((appointment) => {
        if (!this.auth.can('visits.manage') || appointment.doctorName !== this.auth.fullName()) {
          return throwError(() => problem(403, 'توثيق الزيارة للطبيب صاحب الموعد فقط.'));
        }
        if (this.visits.has(payload.appointmentId)) {
          return throwError(() => problem(409, 'لهذا الموعد زيارة موثقة.'));
        }
        if (!['CheckedIn', 'InProgress'].includes(appointment.status)) {
          return throwError(() => problem(409, 'لا تُوثَّق زيارة قبل تسجيل حضور المريض.'));
        }
        const items = payload.items.map((item) => ({
          ...item,
          serviceName: SERVICES.find((s) => s.id === item.serviceId)?.name ?? '',
        }));
        const visit = {
          id: this.nextId++,
          diagnosis: payload.diagnosis,
          notes: payload.notes,
          items,
          consultationFee: CONSULTATION_FEE,
          total: items.reduce((sum, i) => sum + i.quantity * i.unitPrice, CONSULTATION_FEE),
          invoiceCode: `INV-${1042 + this.nextId}`,
          patientId: appointment.patientId,
          date: appointment.date,
          doctorName: appointment.doctorName,
        };
        // The server completes the appointment inside the same transaction.
        const start$ =
          appointment.status === 'CheckedIn'
            ? this.appointments.changeStatus(appointment.id, 'InProgress')
            : of(appointment);
        return start$.pipe(
          concatMap(() => this.appointments.changeStatus(appointment.id, 'Completed')),
          map(() => {
            this.visits.set(payload.appointmentId, visit);
            return visit;
          }),
        );
      }),
    );
  }

  updateNotes(visitId: number, notes: VisitNotes): Observable<Visit> {
    return timer(DELAY_MS).pipe(
      switchMap(() => {
        const entry = [...this.visits].find(([, v]) => v.id === visitId);
        if (!entry) return throwError(() => problem(404, 'الزيارة غير موجودة.'));
        const updated = { ...entry[1], ...notes };
        this.visits.set(entry[0], updated);
        return of(updated);
      }),
    );
  }

  /** The server already limits a doctor to their own appointments. */
  private find(id: number): Observable<Appointment> {
    return this.appointments.list({ from: '0000-01-01', to: '9999-12-31' }).pipe(
      switchMap((all) => {
        const found = all.find((a) => a.id === id);
        return found ? of(found) : throwError(() => problem(404, 'الموعد غير موجود.'));
      }),
    );
  }

  /** What a patient file needs from this mock: every visit of the patient, newest first. */
  recordsOf(patientId: number): VisitRecord[] {
    return [...EARLIER_VISITS, ...this.visits.values()]
      .filter((v) => v.patientId === patientId)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  private historyOf(patientId: number): ToothProcedure[] {
    return this.recordsOf(patientId).flatMap((v) =>
      v.items
        .filter((i) => i.toothNumber !== null)
        .map((i) => ({ tooth: i.toothNumber!, service: i.serviceName, date: v.date })),
    );
  }
}
