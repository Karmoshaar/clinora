import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { InvoiceDetails, InvoicesPage, InvoicesQuery } from './invoices.models';

/** The server limits a doctor to the invoices of their own visits. */
export abstract class InvoicesApi {
  abstract list(query: InvoicesQuery): Observable<InvoicesPage>;
  abstract get(id: number): Observable<InvoiceDetails>;
}

@Injectable()
export class HttpInvoicesApi extends InvoicesApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/invoices`;

  list({ q, status, patientId, page, size }: InvoicesQuery): Observable<InvoicesPage> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q) params = params.set('q', q);
    if (status) params = params.set('status', status);
    if (patientId) params = params.set('patientId', patientId);
    return this.http.get<InvoicesPage>(this.url, { params });
  }

  get(id: number): Observable<InvoiceDetails> {
    return this.http.get<InvoiceDetails>(`${this.url}/${id}`);
  }
}
