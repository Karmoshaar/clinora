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

type MockRecord = VisitRecord & { patientId: number; consultationFee: number };

/** The invoice number doubles as the visit id. Each item is [service id, tooth]. */
function earlier(
  number: number,
  patientId: number,
  date: string,
  doctorName: string,
  diagnosis: string,
  treatments: [number, number | null][],
  notes: string | null = null,
): MockRecord {
  const items = treatments.map(([serviceId, toothNumber]) => {
    const service = SERVICES.find((s) => s.id === serviceId)!;
    return {
      serviceId,
      serviceName: service.name,
      toothNumber,
      quantity: 1,
      unitPrice: service.price,
    };
  });
  return {
    id: number,
    patientId,
    date,
    doctorName,
    diagnosis,
    notes,
    items,
    consultationFee: CONSULTATION_FEE,
    total: totalOf(items),
    invoiceId: number,
    invoiceCode: codeOf(number),
  };
}

const codeOf = (number: number): string => `INV-${String(number).padStart(4, '0')}`;

function totalOf(items: { quantity: number; unitPrice: number }[]): number {
  return items.reduce((sum, i) => sum + i.quantity * i.unitPrice, CONSULTATION_FEE);
}

const LAST_SAMPLE_INVOICE = 1042;
const RANA = 'رنا الخطيب';
const OMAR = 'عمر السيد';
const MAYA = 'مايا درويش';

/** Visits from before today, so patient files and invoices have something to show. */
const EARLIER_VISITS: MockRecord[] = [
  earlier(
    981,
    1,
    '2026-09-03',
    RANA,
    'تسوس في الرحى السفلية اليسرى',
    [[1, 36]],
    'مراجعة بعد ثلاثة أشهر.',
  ),
  earlier(995, 9, '2026-09-29', MAYA, 'تسوس عميق', [[2, 46]]),
  earlier(1007, 1, '2026-10-01', OMAR, 'تصبغات على القواطع', [[5, 11]]),
  earlier(1012, 4, '2026-10-15', RANA, 'كسر في ضاحك علوي', [[3, 24]]),
  earlier(1021, 10, '2026-11-05', RANA, 'تنظيف دوري', [[5, null]]),
  earlier(1024, 8, '2026-11-11', MAYA, 'تسوس متعدد', [
    [1, 15],
    [1, 16],
  ]),
  earlier(1027, 5, '2026-11-19', OMAR, 'سن غير قابل للترميم', [[4, 38]]),
  earlier(1028, 3, '2026-11-20', RANA, 'تسوس سطحي', [[1, 26]]),
  earlier(1031, 1, '2026-11-24', RANA, 'التهاب لثة خفيف', [[5, null]], 'العناية بالخيط يومياً.'),
  earlier(1034, 25, '2026-11-25', OMAR, 'التهاب لب', [
    [2, 14],
    [3, 14],
  ]),
  earlier(1038, 2, '2026-11-28', RANA, 'التهاب لب', [[2, 36]]),
  earlier(1040, 18, '2026-11-29', MAYA, 'معاينة', []),
  earlier(1042, 6, '2026-11-30', OMAR, 'تسوس في ناب علوي', [[1, 13]]),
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
        const id = this.nextId++;
        const visit = {
          id,
          diagnosis: payload.diagnosis,
          notes: payload.notes,
          items,
          consultationFee: CONSULTATION_FEE,
          total: totalOf(items),
          invoiceId: LAST_SAMPLE_INVOICE + id,
          invoiceCode: codeOf(LAST_SAMPLE_INVOICE + id),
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

  /** For the other mocks: every visit, newest first. */
  records(): MockRecord[] {
    return [...EARLIER_VISITS, ...this.visits.values()].sort(
      (a, b) => b.date.localeCompare(a.date) || b.invoiceId - a.invoiceId,
    );
  }

  recordsOf(patientId: number): VisitRecord[] {
    return this.records().filter((v) => v.patientId === patientId);
  }

  private historyOf(patientId: number): ToothProcedure[] {
    return this.recordsOf(patientId).flatMap((v) =>
      v.items
        .filter((i) => i.toothNumber !== null)
        .map((i) => ({ tooth: i.toothNumber!, service: i.serviceName, date: v.date })),
    );
  }
}
