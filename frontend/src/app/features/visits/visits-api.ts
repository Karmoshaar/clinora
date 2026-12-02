import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ServiceItem, Visit, VisitContext, VisitCreateRequest, VisitNotes } from './visits.models';

export abstract class VisitsApi {
  abstract context(appointmentId: number): Observable<VisitContext>;
  abstract services(): Observable<ServiceItem[]>;
  /** Saves the visit, completes the appointment and creates the invoice, all or nothing. */
  abstract create(payload: VisitCreateRequest): Observable<Visit>;
  abstract updateNotes(visitId: number, notes: VisitNotes): Observable<Visit>;
}

@Injectable()
export class HttpVisitsApi extends VisitsApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;

  context(appointmentId: number): Observable<VisitContext> {
    return this.http.get<VisitContext>(`${this.url}/appointments/${appointmentId}/visit`);
  }

  services(): Observable<ServiceItem[]> {
    return this.http.get<ServiceItem[]>(`${this.url}/services`);
  }

  create(payload: VisitCreateRequest): Observable<Visit> {
    return this.http.post<Visit>(`${this.url}/visits`, payload);
  }

  updateNotes(visitId: number, notes: VisitNotes): Observable<Visit> {
    return this.http.put<Visit>(`${this.url}/visits/${visitId}`, notes);
  }
}
