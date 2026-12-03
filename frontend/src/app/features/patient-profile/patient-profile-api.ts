import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';

import { Appointment } from '@features/appointments';
import { Patient } from '@features/patients';
import { VisitRecord } from '@features/visits';
import { ToothProcedure } from '@shared/ui/tooth-chart/tooth-chart';
import { environment } from '../../../environments/environment';
import { InvoiceSummary, PatientProfileData } from './patient-profile.models';

/** Everything in one patient's file. The server limits each list to what the user may see. */
export abstract class PatientProfileApi {
  abstract load(patientId: number): Observable<PatientProfileData>;
  /** Replaces the patient's allergies and chronic conditions. */
  abstract updateConditions(patientId: number, conditionIds: number[]): Observable<void>;
}

@Injectable()
export class HttpPatientProfileApi extends PatientProfileApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;

  load(patientId: number): Observable<PatientProfileData> {
    const patient = `${this.url}/patients/${patientId}`;
    const params = new HttpParams().set('patientId', patientId);
    return forkJoin({
      patient: this.http.get<Patient>(patient),
      history: this.http.get<{ appointments: Appointment[]; visits: VisitRecord[] }>(
        `${patient}/history`,
      ),
      teeth: this.http.get<ToothProcedure[]>(`${patient}/odontogram`),
      invoices: this.http.get<InvoiceSummary[]>(`${this.url}/invoices`, { params }),
    }).pipe(map(({ history, ...rest }) => ({ ...rest, ...history })));
  }

  updateConditions(patientId: number, conditionIds: number[]): Observable<void> {
    return this.http.put<void>(`${this.url}/patients/${patientId}/conditions`, { conditionIds });
  }
}
