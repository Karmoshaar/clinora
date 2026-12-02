import { Routes } from '@angular/router';
import { nav, shellRoutes } from '@features/shell';

// The app only wires features together. Each feature owns its own routes file.
// A top-level route with nav(...) data shows up in the sidebar for the roles it allows.
export const routes: Routes = [
  {
    path: 'login',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  ...shellRoutes([
    {
      path: 'dashboard',
      data: nav('الرئيسية', 'home'),
      loadChildren: () =>
        import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
    },
    {
      path: 'patients',
      data: nav('المرضى', 'people'),
      loadChildren: () =>
        import('./features/patients/patients.routes').then((m) => m.PATIENTS_ROUTES),
    },
    { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  ]),
  { path: '**', redirectTo: 'dashboard' },
];
