import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthApi } from '../auth-api';
import { Login, loginErrorMessage } from './login';

function setup(api: Partial<AuthApi>) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthApi, useValue: api }],
  });
  const fixture = TestBed.createComponent(Login);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const type = (selector: string, value: string) => {
    const input = el.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const submit = async () => {
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
  };
  return { fixture, el, type, submit };
}

describe('Login', () => {
  beforeEach(() => sessionStorage.clear());

  it('does not call the server while the form is empty', async () => {
    const login = vi.fn();
    const { el, submit } = setup({ login });
    await submit();
    expect(login).not.toHaveBeenCalled();
    expect(el.textContent).toContain('أدخل البريد الإلكتروني.');
  });

  it('shows the wrong-credentials message on 401', async () => {
    const { el, type, submit } = setup({
      login: () => throwError(() => new HttpErrorResponse({ status: 401 })),
    });
    type('input[type=email]', 'a@clinic.example');
    type('input[formcontrolname=password]', 'wrong');
    await submit();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('غير صحيحة');
  });

  it('goes to the dashboard after a successful login', async () => {
    const { type, submit } = setup({
      login: () => of({ token: 't', role: 'Doctor' as const, fullName: 'رنا' }),
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    type('input[type=email]', 'rana@clinic.example');
    type('input[formcontrolname=password]', 'Clinora@123');
    await submit();
    expect(navigate).toHaveBeenCalledWith('/dashboard');
  });

  it('explains a disabled account differently from a wrong password', () => {
    expect(loginErrorMessage(403)).toContain('معطل');
    expect(loginErrorMessage(401)).not.toBe(loginErrorMessage(403));
  });
});
