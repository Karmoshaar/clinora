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
import { authGuard, capabilityGuard } from './auth.guards';

const doctor = { token: 't', role: 'Doctor' as const, fullName: 'رنا' };

function setup() {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthApi, useValue: { login: () => of(doctor) } }],
  });
  return { auth: TestBed.inject(AuthService), router: TestBed.inject(Router) };
}
const run = (guard: typeof authGuard, url = '/dashboard') =>
  TestBed.runInInjectionContext(() =>
    guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );

describe('guards', () => {
  it('sends a signed-out visitor to login and remembers the page', () => {
    const { router } = setup();
    const result = run(authGuard, '/patients');
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fpatients');
  });

  it('lets a signed-in user through', async () => {
    const { auth } = setup();
    await firstValueFrom(auth.login({ email: 'a@b.co', password: 'x' }));
    expect(run(authGuard)).toBe(true);
  });

  it('blocks a role without the capability and sends it to the dashboard', async () => {
    const { auth, router } = setup();
    await firstValueFrom(auth.login({ email: 'a@b.co', password: 'x' }));
    const result = run(capabilityGuard('users.manage'));
    expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
  });

  it('allows a role that has the capability', async () => {
    const { auth } = setup();
    await firstValueFrom(auth.login({ email: 'a@b.co', password: 'x' }));
    expect(run(capabilityGuard('patients.view'))).toBe(true);
  });

  it('blocks a signed-out visitor from a capability route', () => {
    setup();
    expect(run(capabilityGuard('patients.view'))).toBeInstanceOf(UrlTree);
  });
});
