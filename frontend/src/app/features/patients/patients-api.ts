import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  MedicalCondition,
  Patient,
  PatientsPage,
  PatientsQuery,
  PatientUpsertRequest,
} from './patients.models';

/** The only place that knows how patients data reaches the server: swap the implementation, not the screens. */
export abstract class PatientsApi {
  abstract list(query: PatientsQuery): Observable<PatientsPage>;
  abstract create(payload: PatientUpsertRequest): Observable<Patient>;
  abstract update(id: number, payload: PatientUpsertRequest): Observable<Patient>;
  abstract medicalConditions(): Observable<MedicalCondition[]>;
}

@Injectable()
export class HttpPatientsApi extends PatientsApi {
  private readonly http = inject(HttpClient);

  list({ q, page, size }: PatientsQuery): Observable<PatientsPage> {
    let params = new HttpParams().set('page', page).set('size', size);
    const trimmed = q?.trim();
    if (trimmed) {
      params = params.set('q', trimmed);
    }
    return this.http.get<PatientsPage>(`${environment.apiUrl}/patients`, { params });
  }

  create(payload: PatientUpsertRequest): Observable<Patient> {
    return this.http.post<Patient>(`${environment.apiUrl}/patients`, payload);
  }

  update(id: number, payload: PatientUpsertRequest): Observable<Patient> {
    return this.http.put<Patient>(`${environment.apiUrl}/patients/${id}`, payload);
  }

  medicalConditions(): Observable<MedicalCondition[]> {
    return this.http.get<MedicalCondition[]>(`${environment.apiUrl}/medical-conditions`);
  }
}
