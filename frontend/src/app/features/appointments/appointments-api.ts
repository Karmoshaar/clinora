import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  Appointment,
  AppointmentsQuery,
  AppointmentStatus,
  AppointmentUpsertRequest,
} from './appointments.models';

/** The only place that knows how appointments reach the server. */
export abstract class AppointmentsApi {
  abstract list(query: AppointmentsQuery): Observable<Appointment[]>;
  abstract create(payload: AppointmentUpsertRequest): Observable<Appointment>;
  abstract update(id: number, payload: AppointmentUpsertRequest): Observable<Appointment>;
  abstract changeStatus(id: number, status: AppointmentStatus): Observable<Appointment>;
}

@Injectable()
export class HttpAppointmentsApi extends AppointmentsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/appointments`;

  list({ from, to, doctorId }: AppointmentsQuery): Observable<Appointment[]> {
    let params = new HttpParams().set('from', from).set('to', to);
    if (doctorId) {
      params = params.set('doctorId', doctorId);
    }
    return this.http.get<Appointment[]>(this.url, { params });
  }

  create(payload: AppointmentUpsertRequest): Observable<Appointment> {
    return this.http.post<Appointment>(this.url, payload);
  }

  update(id: number, payload: AppointmentUpsertRequest): Observable<Appointment> {
    return this.http.put<Appointment>(`${this.url}/${id}`, payload);
  }

  changeStatus(id: number, status: AppointmentStatus): Observable<Appointment> {
    return this.http.patch<Appointment>(`${this.url}/${id}/status`, { status });
  }
}
