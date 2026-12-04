import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ActivatedRouteSnapshot, provideRouter, withViewTransitions } from '@angular/router';

import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { AuthApi, HttpAuthApi, MockAuthApi, errorInterceptor, jwtInterceptor } from '@core/auth';
import { HttpLookupsApi, LinkedLookupsApi, LookupsApi, MockLookupsApi } from '@core/lookups';
import { AppointmentsApi, HttpAppointmentsApi, MockAppointmentsApi } from '@features/appointments';
import { AttachmentsApi, HttpAttachmentsApi, MockAttachmentsApi } from '@features/attachments';
import { DashboardApi, HttpDashboardApi, MockDashboardApi } from '@features/dashboard';
import { HttpInvoicesApi, InvoicesApi, MockInvoicesApi } from '@features/invoices';
import { HttpVisitsApi, MockVisitsApi, VisitsApi } from '@features/visits';
import { HttpPatientsApi, MockPatientsApi, PatientsApi } from '@features/patients';
import {
  HttpPatientProfileApi,
  LinkedPatientProfileApi,
  MockPatientProfileApi,
  PatientProfileApi,
} from '@features/patient-profile';

const realPatients = !environment.useMock || environment.linkAuthAndPatients;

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
    // environment.useMock decides whether the screens talk to the API or to sample data.
    // linkAuthAndPatients turns on the parts the backend already serves, while the rest stays sample.
    { provide: AuthApi, useClass: realPatients ? HttpAuthApi : MockAuthApi },
    {
      provide: LookupsApi,
      useClass: !environment.useMock
        ? HttpLookupsApi
        : environment.linkAuthAndPatients
          ? LinkedLookupsApi
          : MockLookupsApi,
    },
    ...(environment.linkAuthAndPatients ? [HttpLookupsApi, MockLookupsApi] : []),
    { provide: PatientsApi, useClass: realPatients ? HttpPatientsApi : MockPatientsApi },
    { provide: VisitsApi, useClass: environment.useMock ? MockVisitsApi : HttpVisitsApi },
    { provide: InvoicesApi, useClass: environment.useMock ? MockInvoicesApi : HttpInvoicesApi },
    { provide: DashboardApi, useClass: environment.useMock ? MockDashboardApi : HttpDashboardApi },
    {
      provide: AppointmentsApi,
      useClass: environment.useMock ? MockAppointmentsApi : HttpAppointmentsApi,
    },
    {
      provide: PatientProfileApi,
      useClass: !environment.useMock
        ? HttpPatientProfileApi
        : environment.linkAuthAndPatients
          ? LinkedPatientProfileApi
          : MockPatientProfileApi,
    },
    {
      provide: AttachmentsApi,
      useClass: environment.useMock ? MockAttachmentsApi : HttpAttachmentsApi,
    },
  ],
};
