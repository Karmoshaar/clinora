import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, of } from 'rxjs';

import { AuthApi } from './auth-api';
import { AuthService } from './auth.service';
import { authGuard, roleGuard } from './auth.guards';

const doctor = { token: 't', role: 'Doctor' as const, fullName: 'رنا' };

function setup() {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthApi, useValue: { login: () => of(doctor) } }],
  });
  return { auth: TestBed.inject(AuthService), router: TestBed.inject(Router) };
}
const run = (guard: typeof authGuard, data: Record<string, unknown> = {}, url = '/dashboard') =>
  TestBed.runInInjectionContext(() =>
    guard({ data } as unknown as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );

describe('guards', () => {
  it('sends a signed-out visitor to login and remembers the page', () => {
    const { router } = setup();
    const result = run(authGuard, {}, '/patients');
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fpatients');
  });

  it('lets a signed-in user through', async () => {
    const { auth } = setup();
    await firstValueFrom(auth.login({ email: 'a@b.co', password: 'x' }));
    expect(run(authGuard)).toBe(true);
  });

  it('blocks a role that is not allowed on the route', async () => {
    const { auth, router } = setup();
    await firstValueFrom(auth.login({ email: 'a@b.co', password: 'x' }));
    const result = run(roleGuard, { roles: ['Admin'] });
    expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
  });

  it('allows a role that is listed', async () => {
    const { auth } = setup();
    await firstValueFrom(auth.login({ email: 'a@b.co', password: 'x' }));
    expect(run(roleGuard, { roles: ['Doctor', 'Admin'] })).toBe(true);
  });
});
