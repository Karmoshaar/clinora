import { Injectable, inject } from '@angular/core';
import { Observable, of, switchMap, timer } from 'rxjs';

import { AuthService } from '@core/auth';
import { DashboardApi, DashboardSummary } from './dashboard-api';

/** Fictional figures. The real ones come from the server's views. */
@Injectable()
export class MockDashboardApi extends DashboardApi {
  private readonly auth = inject(AuthService);

  summary(): Observable<DashboardSummary> {
    return timer(300).pipe(switchMap(() => of(this.forCurrentRole())));
  }

  private forCurrentRole(): DashboardSummary {
    const invoices = [
      { code: 'INV-1042', patientName: 'سامر حداد', total: 200, paid: 120, remaining: 80 },
      { code: 'INV-1040', patientName: 'لينا درويش', total: 320, paid: 0, remaining: 320 },
    ];
    // A doctor sees only the figures of their own visits.
    if (!this.auth.can('appointments.view_all')) {
      return { myVisitsThisMonth: 42, unpaidInvoices: invoices.slice(0, 1) };
    }
    return {
      patientsCount: 1304,
      revenueToday: 640,
      revenueMonth: 8450,
      outstanding: 400,
      unpaidInvoices: invoices,
    };
  }
}
