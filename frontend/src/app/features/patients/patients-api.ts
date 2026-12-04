import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Patient, PatientsPage, PatientsQuery, PatientUpsertRequest } from './patients.models';

/** The only place that knows how patients data reaches the server: swap the implementation, not the screens. */
export abstract class PatientsApi {
  abstract list(query: PatientsQuery): Observable<PatientsPage>;
  /** The whole patient. List rows may lack fields, so editing always starts from this. */
  abstract get(id: number): Observable<Patient>;
  abstract create(payload: PatientUpsertRequest): Observable<Patient>;
  abstract update(id: number, payload: PatientUpsertRequest): Observable<Patient>;
}

/** The server's names for the same patient. */
interface ServerPatient extends Omit<Patient, 'id' | 'birthDate'> {
  patientId: number;
  dateOfBirth: string;
}

interface ServerPage {
  items: ServerPatient[];
  totalCount: number;
}

/** The server refuses larger pages. */
const MAX_PAGE_SIZE = 100;

const fromServer = ({ patientId, dateOfBirth, ...rest }: ServerPatient): Patient => ({
  ...rest,
  id: patientId,
  birthDate: dateOfBirth,
});

const toServer = ({ birthDate, conditions: _, ...rest }: PatientUpsertRequest) => ({
  ...rest,
  dateOfBirth: birthDate,
});

const CONDITIONS_FAILED = 'حُفظت بيانات المريض ولم تُحفظ الحالات الطبية. أعد الضغط على الحفظ.';

@Injectable()
export class HttpPatientsApi extends PatientsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/patients`;
  /** Patients created whose conditions failed, so pressing save again does not create a twin. */
  private readonly unfinished = new Map<string, number>();

  list({ q, page, size }: PatientsQuery): Observable<PatientsPage> {
    let params = new HttpParams()
      .set('pageNumber', page)
      .set('pageSize', Math.min(size, MAX_PAGE_SIZE));
    const trimmed = q?.trim();
    if (trimmed) {
      params = params.set('search', trimmed);
    }
    return this.http
      .get<ServerPage>(this.url, { params })
      .pipe(map(({ items, totalCount }) => ({ items: items.map(fromServer), total: totalCount })));
  }

  get(id: number): Observable<Patient> {
    return this.http.get<ServerPatient>(`${this.url}/${id}`).pipe(map(fromServer));
  }

  create(payload: PatientUpsertRequest): Observable<Patient> {
    const key = `${payload.fullName}|${payload.phone}|${payload.birthDate}`;
    const existing = this.unfinished.get(key);
    const save$ = existing
      ? this.http.put<ServerPatient>(`${this.url}/${existing}`, toServer(payload))
      : this.http.post<ServerPatient>(this.url, toServer(payload));

    return save$.pipe(
      switchMap((saved) => {
        this.unfinished.set(key, saved.patientId);
        // A new patient with nothing ticked needs no second request.
        const needed = existing !== undefined || payload.conditions.length > 0;
        return this.withConditions(saved, payload.conditions, needed);
      }),
      tap(() => this.unfinished.delete(key)),
    );
  }

  update(id: number, payload: PatientUpsertRequest): Observable<Patient> {
    return this.http
      .put<ServerPatient>(`${this.url}/${id}`, toServer(payload))
      .pipe(switchMap((saved) => this.withConditions(saved, payload.conditions, true)));
  }

  /**
   * The server ignores conditions sent with the patient, so they go on their own route. Allergies
   * must never be lost quietly: a failure here fails the whole save with a clear message.
   */
  private withConditions(
    saved: ServerPatient,
    conditionIds: number[],
    needed: boolean,
  ): Observable<Patient> {
    const patient = fromServer(saved);
    if (!needed) return of({ ...patient, conditions: [] });
    return this.http.put<void>(`${this.url}/${patient.id}/conditions`, { conditionIds }).pipe(
      map(() => ({ ...patient, conditions: conditionIds })),
      catchError(() =>
        throwError(
          () => new HttpErrorResponse({ status: 422, error: { detail: CONDITIONS_FAILED } }),
        ),
      ),
    );
  }
}
