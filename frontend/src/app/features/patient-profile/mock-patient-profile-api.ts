import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, switchMap } from 'rxjs';

import { AuthService } from '@core/auth';
import { AppointmentsApi } from '@features/appointments';
import { PatientsApi } from '@features/patients';
import { MockVisitsApi, VisitRecord, VisitsApi } from '@features/visits';
import { PatientProfileApi } from './patient-profile-api';
import { InvoiceSummary, PatientProfileData } from './patient-profile.models';

/** What was already paid on the sample invoices; anything else is unpaid. */
const PAID: Record<string, number> = { 'INV-0981': 60, 'INV-1007': 20, 'INV-1031': 45 };

@Injectable()
export class MockPatientProfileApi extends PatientProfileApi {
  private readonly auth = inject(AuthService);
  private readonly patients = inject(PatientsApi);
  private readonly appointments = inject(AppointmentsApi);
  private readonly visits = inject(VisitsApi);

  load(patientId: number): Observable<PatientProfileData> {
    return forkJoin({
      page: this.patients.list({ q: '', page: 1, size: 1000 }),
      appointments: this.appointments.list({ from: '0000-01-01', to: '9999-12-31' }),
    }).pipe(
      map(({ page, appointments }) => {
        const patient = page.items.find((p) => p.id === patientId);
        if (!patient) {
          throw new HttpErrorResponse({ status: 404, error: { detail: 'المريض غير موجود.' } });
        }
        const visits = this.visits instanceof MockVisitsApi ? this.visits.recordsOf(patientId) : [];
        return {
          patient,
          appointments: appointments
            .filter((a) => a.patientId === patientId)
            .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`)),
          visits,
          teeth: visits.flatMap((v) =>
            v.items
              .filter((i) => i.toothNumber !== null)
              .map((i) => ({ tooth: i.toothNumber!, service: i.serviceName, date: v.date })),
          ),
          invoices: this.invoicesOf(visits),
        };
      }),
    );
  }

  updateConditions(patientId: number, conditionIds: number[]): Observable<void> {
    return this.patients.list({ q: '', page: 1, size: 1000 }).pipe(
      switchMap(({ items }) => {
        const patient = items.find((p) => p.id === patientId)!;
        return this.patients.update(patientId, { ...patient, conditions: conditionIds });
      }),
      map(() => undefined),
    );
  }

  /** A doctor sees only the invoices of their own visits. */
  private invoicesOf(visits: VisitRecord[]): InvoiceSummary[] {
    const own = this.auth.can('appointments.view_all') ? null : this.auth.fullName();
    return visits
      .filter((v) => own === null || v.doctorName === own)
      .map((v) => {
        const paid = PAID[v.invoiceCode] ?? 0;
        return {
          id: v.id,
          code: v.invoiceCode,
          date: v.date,
          netAmount: v.total,
          paidAmount: paid,
          remainingAmount: v.total - paid,
          status: paid === 0 ? 'Unpaid' : paid < v.total ? 'PartiallyPaid' : 'Paid',
        };
      });
  }
}
