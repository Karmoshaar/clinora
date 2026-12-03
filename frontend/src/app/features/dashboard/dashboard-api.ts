import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

export interface UnpaidInvoice {
  id: number;
  /** Printed invoice number, e.g. INV-1042. */
  code: string;
  patientName: string;
  total: number;
  paid: number;
  remaining: number;
}

/**
 * Figures the server computes. The browser never adds up money. A field the signed-in role may not
 * see is simply absent.
 */
export interface DashboardSummary {
  patientsCount?: number;
  revenueToday?: number;
  revenueMonth?: number;
  outstanding?: number;
  myVisitsThisMonth?: number;
  unpaidInvoices: UnpaidInvoice[];
}

export abstract class DashboardApi {
  abstract summary(): Observable<DashboardSummary>;
}

@Injectable()
export class HttpDashboardApi extends DashboardApi {
  private readonly http = inject(HttpClient);

  summary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${environment.apiUrl}/dashboard`);
  }
}
