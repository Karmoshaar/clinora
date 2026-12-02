import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Role } from './auth.models';
import { AuthService } from './auth.service';
import { Capability, hasCapability } from './permissions';

/** Signed-in users only; remembers where they wanted to go. */
export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);
  return inject(AuthService).isLoggedIn()
    ? true
    : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Route guard derived from the central permissions map. */
export function capabilityGuard(capability: Capability): CanActivateFn {
  return () => {
    const router = inject(Router);
    return hasCapability(inject(AuthService).role(), capability)
      ? true
      : router.createUrlTree(['/dashboard']);
  };
}

/** Use with route data: { roles: ['Admin'] }. The server still enforces the same rule. */
export const roleGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const roles = (route.data['roles'] ?? []) as Role[];
  const role = inject(AuthService).role();
  return role !== null && (roles.length === 0 || roles.includes(role))
    ? true
    : router.createUrlTree(['/dashboard']);
};
