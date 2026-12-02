import { Routes } from '@angular/router';

/** Routes of the dashboard feature (mounted at /dashboard). */
export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    title: 'الرئيسية | CLINORA',
    loadComponent: () => import('./dashboard').then((m) => m.Dashboard),
  },
];
