import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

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
