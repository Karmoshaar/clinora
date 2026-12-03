import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, switchMap } from 'rxjs';

import { AppointmentsApi } from '@features/appointments';
import { InvoicesApi } from '@features/invoices';
import { PatientsApi } from '@features/patients';
import { MockVisitsApi, VisitsApi } from '@features/visits';
import { MAX_INVOICES, PatientProfileApi } from './patient-profile-api';
import { PatientProfileData } from './patient-profile.models';

@Injectable()
export class MockPatientProfileApi extends PatientProfileApi {
  private readonly patients = inject(PatientsApi);
  private readonly appointments = inject(AppointmentsApi);
  private readonly invoices = inject(InvoicesApi);
  private readonly visits = inject(VisitsApi);

  load(patientId: number): Observable<PatientProfileData> {
    return forkJoin({
      page: this.patients.list({ q: '', page: 1, size: 1000 }),
      appointments: this.appointments.list({ from: '0000-01-01', to: '9999-12-31' }),
      invoices: this.invoices.list({ patientId, page: 1, size: MAX_INVOICES }),
    }).pipe(
      map(({ page, appointments, invoices }) => {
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
          invoices: invoices.items,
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
}
