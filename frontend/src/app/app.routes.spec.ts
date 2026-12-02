import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';
import { of } from 'rxjs';

import { ALL_ROLES, AuthApi, AuthService, Role, hasCapability } from '@core/auth';
import { NavData, navItems } from '@shell';
import { routes } from './app.routes';

describe('app routes RBAC & nav parity', () => {
  const shellRoute = routes.find((r) => r.path === '');
  const children = shellRoute?.children ?? [];

  it('guards every nav route with canActivate matching its nav capability', () => {
    const navRoutes = children.filter((r) => r.data?.['nav']);
    expect(navRoutes.length).toBeGreaterThan(0);

    for (const route of navRoutes) {
      const navData = route.data?.['nav'] as NavData;
      expect(navData.capability).toBeDefined();
      expect(route.canActivate?.length).toBeGreaterThan(0);
    }
  });

  it('keeps nav items and route guards in sync across all roles', async () => {
    const dummyRoute = {} as ActivatedRouteSnapshot;
    const dummyState = { url: '/patients' } as RouterStateSnapshot;

    for (const role of [...ALL_ROLES, null] as (Role | null)[]) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          {
            provide: AuthApi,
            useValue: { login: () => of({ token: 't', role: role ?? 'Doctor', fullName: 'Test' }) },
          },
        ],
      });
      sessionStorage.clear();
      const auth = TestBed.inject(AuthService);
      if (role) {
        auth.login({ email: 'a@b.co', password: 'x' }).subscribe();
      }

      const visiblePaths = navItems(children, auth.role()).map((item) => item.path);

      for (const route of children) {
        const navData = route.data?.['nav'] as NavData | undefined;
        if (!navData || !route.path) continue;

        const guard = route.canActivate?.[0] as CanActivateFn | undefined;
        const guardResult = guard
          ? TestBed.runInInjectionContext(() => guard(dummyRoute, dummyState))
          : true;
        const allowedByGuard = guardResult === true;
        const allowedByNav = visiblePaths.includes(`/${route.path}`);

        expect(allowedByGuard).toBe(allowedByNav);
        if (navData.capability) {
          expect(allowedByGuard).toBe(hasCapability(role, navData.capability));
        }
      }
    }
  });
});
