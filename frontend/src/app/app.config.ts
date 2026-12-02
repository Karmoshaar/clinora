import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withViewTransitions } from '@angular/router';

import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { AuthApi, HttpAuthApi, MockAuthApi, errorInterceptor, jwtInterceptor } from '@core/auth';
import { HttpLookupsApi, LookupsApi, MockLookupsApi } from '@core/lookups';
import { HttpPatientsApi, MockPatientsApi, PatientsApi } from '@features/patients';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withViewTransitions()),
    provideHttpClient(withInterceptors([jwtInterceptor, errorInterceptor])),
    // One switch (environment.useMock) decides whether the screens talk to the API or to sample data.
    { provide: AuthApi, useClass: environment.useMock ? MockAuthApi : HttpAuthApi },
    { provide: LookupsApi, useClass: environment.useMock ? MockLookupsApi : HttpLookupsApi },
    { provide: PatientsApi, useClass: environment.useMock ? MockPatientsApi : HttpPatientsApi },
  ],
};
