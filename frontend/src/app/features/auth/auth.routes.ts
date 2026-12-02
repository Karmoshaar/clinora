import { Routes } from '@angular/router';

/** Public routes of the auth feature (mounted at /login). */
export const AUTH_ROUTES: Routes = [
  {
    path: '',
    title: 'تسجيل الدخول | CLINORA',
    loadComponent: () => import('./login/login').then((m) => m.Login),
  },
];
