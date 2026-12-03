import { Routes } from '@angular/router';
import { capabilityGuard } from '@core/auth';
import { nav, shellRoutes } from '@shell';

// The app only wires features together. Each feature owns its own routes file.
// A top-level route with nav(...) data shows up in the sidebar for the roles its capability allows.
export const routes: Routes = [
  {
    path: 'login',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  ...shellRoutes([
    {
      path: 'dashboard',
      data: nav('الرئيسية', 'home', 'dashboard.view'),
      canActivate: [capabilityGuard('dashboard.view')],
      loadChildren: () =>
        import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
    },
    {
      path: 'appointments',
      data: nav('المواعيد', 'event', 'appointments.view'),
      canActivate: [capabilityGuard('appointments.view')],
      loadChildren: () =>
        import('./features/appointments/appointments.routes').then((m) => m.APPOINTMENTS_ROUTES),
    },
    {
      path: 'patients/:patientId',
      canActivate: [capabilityGuard('patients.view')],
      loadChildren: () =>
        import('./features/patient-profile/patient-profile.routes').then(
          (m) => m.PATIENT_PROFILE_ROUTES,
        ),
    },
    {
      path: 'patients',
      data: nav('المرضى', 'people', 'patients.view'),
      canActivate: [capabilityGuard('patients.view')],
      loadChildren: () =>
        import('./features/patients/patients.routes').then((m) => m.PATIENTS_ROUTES),
    },
    {
      path: 'visits',
      data: nav('الزيارة', 'medical_services', 'visits.view'),
      canActivate: [capabilityGuard('visits.view')],
      loadChildren: () => import('./features/visits/visits.routes').then((m) => m.VISITS_ROUTES),
    },
    {
      path: 'invoices',
      data: nav('الفواتير', 'receipt_long', 'invoices.view'),
      canActivate: [capabilityGuard('invoices.view')],
      loadChildren: () =>
        import('./features/invoices/invoices.routes').then((m) => m.INVOICES_ROUTES),
    },
    { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  ]),
  { path: '**', redirectTo: 'dashboard' },
];
