import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { AuthService } from '@core/auth';
import { InvoicesApi } from '@features/invoices';
import { DashboardApi, DashboardSummary } from './dashboard-api';

const SHOWN = 4;

/** Fictional figures. The real ones come from the server's views. */
@Injectable()
export class MockDashboardApi extends DashboardApi {
  private readonly auth = inject(AuthService);
  private readonly invoices = inject(InvoicesApi);

  /** Dues come from the sample invoices, so this page and the invoices page agree. */
  summary(): Observable<DashboardSummary> {
    return this.invoices.list({ page: 1, size: 1000 }).pipe(
      map(({ items }) => {
        const due = items.filter((i) => i.remainingAmount > 0);
        const unpaidInvoices = due.slice(0, SHOWN).map((i) => ({
          id: i.id,
          code: i.code,
          patientName: i.patientName,
          total: i.netAmount,
          paid: i.paidAmount,
          remaining: i.remainingAmount,
        }));
        // A doctor sees only the figures of their own visits.
        if (!this.auth.can('appointments.view_all')) {
          return { myVisitsThisMonth: 42, unpaidInvoices };
        }
        return {
          patientsCount: 1304,
          revenueToday: 640,
          revenueMonth: 8450,
          outstanding: due.reduce((sum, i) => sum + i.remainingAmount, 0),
          unpaidInvoices,
        };
      }),
    );
  }
}
