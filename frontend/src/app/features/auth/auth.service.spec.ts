import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';

import { AuthApi } from './auth-api';
import { AuthService } from './auth.service';

const response = { token: 'abc', role: 'Doctor' as const, fullName: 'رنا الخطيب' };

describe('AuthService', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthApi, useValue: { login: () => of(response) } }],
    });
  });

  it('keeps the session after login and exposes the role', async () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.isLoggedIn()).toBe(false);
    await firstValueFrom(auth.login({ email: 'a@b.co', password: 'x' }));
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.role()).toBe('Doctor');
    expect(sessionStorage.getItem('clinora.session')).toContain('abc');
  });

  it('clears the session on logout', async () => {
    const auth = TestBed.inject(AuthService);
    await firstValueFrom(auth.login({ email: 'a@b.co', password: 'x' }));
    auth.logout();
    expect(auth.isLoggedIn()).toBe(false);
    expect(sessionStorage.getItem('clinora.session')).toBeNull();
  });

  it('restores a saved session after a reload', () => {
    sessionStorage.setItem('clinora.session', JSON.stringify(response));
    expect(TestBed.inject(AuthService).fullName()).toBe('رنا الخطيب');
  });

  it('ignores a corrupted saved session', () => {
    sessionStorage.setItem('clinora.session', '{not json');
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
  });
});
