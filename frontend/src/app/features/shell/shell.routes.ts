import { Routes } from '@angular/router';
import { authGuard } from '@features/auth';

/** Wraps the signed-in screens in the app layout (sidebar + toolbar). */
export function shellRoutes(children: Routes): Routes {
  return [
    {
      path: '',
      canActivate: [authGuard],
      loadComponent: () => import('./shell').then((m) => m.Shell),
      children,
    },
  ];
}
