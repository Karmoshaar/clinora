import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, switchMap, throwError, timer } from 'rxjs';

import { AuthApi } from './auth-api';
import { LoginRequest, LoginResponse, Role } from './auth.models';

export interface DemoAccount {
  label: string;
  email: string;
  password: string;
  role: Role;
  fullName: string;
}

/** Sample accounts for the in-browser mock (environment.useMock). Not real credentials. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    label: 'مدير النظام',
    email: 'admin@clinic.example',
    password: 'Clinora@123',
    role: 'Admin',
    fullName: 'أحمد سليمان',
  },
  {
    label: 'موظفة الاستقبال',
    email: 'reception@clinic.example',
    password: 'Clinora@123',
    role: 'Receptionist',
    fullName: 'ليان مراد',
  },
  {
    label: 'طبيبة',
    email: 'rana@clinic.example',
    password: 'Clinora@123',
    role: 'Doctor',
    fullName: 'رنا الخطيب',
  },
];

const DISABLED_EMAIL = 'disabled@clinic.example';

@Injectable()
export class MockAuthApi extends AuthApi {
  login({ email, password }: LoginRequest): Observable<LoginResponse> {
    return timer(600).pipe(
      switchMap(() => {
        const normalized = email.trim().toLowerCase();
        if (normalized === DISABLED_EMAIL && password) {
          return throwError(() => new HttpErrorResponse({ status: 403, statusText: 'Forbidden' }));
        }
        const account = DEMO_ACCOUNTS.find(
          (a) => a.email === normalized && a.password === password,
        );
        if (!account) {
          return throwError(
            () => new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' }),
          );
        }
        const token = `mock.${btoa(JSON.stringify({ role: account.role }))}.signature`;
        return of({ token, role: account.role, fullName: account.fullName });
      }),
    );
  }
}
