import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { PatientsApi } from '@features/patients';
import { environment } from '../../../environments/environment';
import { PatientProfileApi } from './patient-profile-api';
import { PatientProfileData } from './patient-profile.models';

/**
 * For linked mode: the patient is the server's. The record lists stay empty, because the server has
 * none yet, and sample visits must never appear in a real patient's file. The medical history has
 * its own route, which a doctor may use although they may not edit the rest of the patient.
 */
@Injectable()
export class LinkedPatientProfileApi extends PatientProfileApi {
  private readonly http = inject(HttpClient);
  private readonly patients = inject(PatientsApi);

  load(patientId: number): Observable<PatientProfileData> {
    return this.patients.list({ page: 1, size: 100 }).pipe(
      map(({ items }) => {
        const patient = items.find((p) => p.id === patientId);
        if (!patient) {
          throw new HttpErrorResponse({ status: 404, error: { detail: 'المريض غير موجود.' } });
        }
        return { patient, appointments: [], visits: [], teeth: [], invoices: [] };
      }),
    );
  }

  updateConditions(patientId: number, conditionIds: number[]): Observable<void> {
    return this.http.put<void>(`${environment.apiUrl}/patients/${patientId}/conditions`, {
      conditionIds,
    });
  }
}
