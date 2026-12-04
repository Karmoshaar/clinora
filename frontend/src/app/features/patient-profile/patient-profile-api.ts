import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';

import { Appointment } from '@features/appointments';
import { InvoicesApi } from '@features/invoices';
import { PatientsApi } from '@features/patients';
import { VisitRecord } from '@features/visits';
import { ToothProcedure } from '@shared/ui/tooth-chart/tooth-chart';
import { environment } from '../../../environments/environment';
import { PatientProfileData } from './patient-profile.models';

/** One patient's invoices fit on one page. */
export const MAX_INVOICES = 100;

/** Everything in one patient's file. The server limits each list to what the user may see. */
export abstract class PatientProfileApi {
  abstract load(patientId: number): Observable<PatientProfileData>;
  /** Replaces the patient's allergies and chronic conditions. */
  abstract updateConditions(patientId: number, conditionIds: number[]): Observable<void>;
}

@Injectable()
export class HttpPatientProfileApi extends PatientProfileApi {
  private readonly http = inject(HttpClient);
  private readonly invoices = inject(InvoicesApi);
  private readonly patients = inject(PatientsApi);
  private readonly url = environment.apiUrl;

  load(patientId: number): Observable<PatientProfileData> {
    const patient = `${this.url}/patients/${patientId}`;
    return forkJoin({
      patient: this.patients.get(patientId),
      history: this.http.get<{ appointments: Appointment[]; visits: VisitRecord[] }>(
        `${patient}/history`,
      ),
      teeth: this.http.get<ToothProcedure[]>(`${patient}/odontogram`),
      invoices: this.invoices.list({ patientId, page: 1, size: MAX_INVOICES }),
    }).pipe(
      map(({ history, invoices, ...rest }) => ({ ...rest, ...history, invoices: invoices.items })),
    );
  }

  updateConditions(patientId: number, conditionIds: number[]): Observable<void> {
    return this.http.put<void>(`${this.url}/patients/${patientId}/conditions`, { conditionIds });
  }
}
