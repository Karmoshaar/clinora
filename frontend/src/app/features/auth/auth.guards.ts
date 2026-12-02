import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Role } from './auth.models';
import { AuthService } from './auth.service';

/** Signed-in users only; remembers where they wanted to go. */
export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return inject(AuthService).isLoggedIn()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Use with route data: { roles: ['Admin'] }. The server still enforces the same rule. */
export const roleGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const roles = (route.data['roles'] ?? []) as Role[];
  const role = inject(AuthService).role();
  return role !== null && (roles.length === 0 || roles.includes(role))
    ? true
    : router.createUrlTree(['/dashboard']);
};
