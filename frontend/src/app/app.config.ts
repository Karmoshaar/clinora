import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ActivatedRouteSnapshot, provideRouter, withViewTransitions } from '@angular/router';

import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { AuthApi, HttpAuthApi, MockAuthApi, errorInterceptor, jwtInterceptor } from '@core/auth';
import { HttpLookupsApi, LookupsApi, MockLookupsApi } from '@core/lookups';
import { AppointmentsApi, HttpAppointmentsApi, MockAppointmentsApi } from '@features/appointments';
import { AttachmentsApi, HttpAttachmentsApi, MockAttachmentsApi } from '@features/attachments';
import { DashboardApi, HttpDashboardApi, MockDashboardApi } from '@features/dashboard';
import { HttpInvoicesApi, InvoicesApi, MockInvoicesApi } from '@features/invoices';
import { HttpVisitsApi, MockVisitsApi, VisitsApi } from '@features/visits';
import { HttpPatientsApi, MockPatientsApi, PatientsApi } from '@features/patients';
import {
  HttpPatientProfileApi,
  MockPatientProfileApi,
  PatientProfileApi,
} from '@features/patient-profile';

/** True when the route is the login page or sits under it. */
function onLoginPage(snapshot: ActivatedRouteSnapshot): boolean {
  if (snapshot.pathFromRoot.some((route) => route.routeConfig?.path === 'login')) return true;
  for (let route: ActivatedRouteSnapshot | null = snapshot; route; route = route.firstChild) {
    if (route.routeConfig?.path === 'login') return true;
  }
  return false;
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withViewTransitions({
        // The login panel -> sidebar animation belongs to signing in and out only.
        // Moving between screens inside the shell must not blank the sidebar.
        onViewTransitionCreated: ({ transition, from, to }) => {
          if (!onLoginPage(from) && !onLoginPage(to)) transition.skipTransition();
        },
      }),
    ),
    provideHttpClient(withInterceptors([jwtInterceptor, errorInterceptor])),
    // One switch (environment.useMock) decides whether the screens talk to the API or to sample data.
    { provide: AuthApi, useClass: environment.useMock ? MockAuthApi : HttpAuthApi },
    { provide: LookupsApi, useClass: environment.useMock ? MockLookupsApi : HttpLookupsApi },
    { provide: PatientsApi, useClass: environment.useMock ? MockPatientsApi : HttpPatientsApi },
    { provide: VisitsApi, useClass: environment.useMock ? MockVisitsApi : HttpVisitsApi },
    { provide: InvoicesApi, useClass: environment.useMock ? MockInvoicesApi : HttpInvoicesApi },
    { provide: DashboardApi, useClass: environment.useMock ? MockDashboardApi : HttpDashboardApi },
    {
      provide: AppointmentsApi,
      useClass: environment.useMock ? MockAppointmentsApi : HttpAppointmentsApi,
    },
    {
      provide: PatientProfileApi,
      useClass: environment.useMock ? MockPatientProfileApi : HttpPatientProfileApi,
    },
    {
      provide: AttachmentsApi,
      useClass: environment.useMock ? MockAttachmentsApi : HttpAttachmentsApi,
    },
  ],
};
