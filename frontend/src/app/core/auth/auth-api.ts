import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse } from './auth.models';

/** The only place that knows how login reaches the server: swap the implementation, not the screens. */
export abstract class AuthApi {
  abstract login(request: LoginRequest): Observable<LoginResponse>;
}

/** What the server sends; the app keeps only what a session needs. */
interface ServerLogin {
  accessToken: string;
  user: { fullNameAr: string; role: LoginResponse['role'] };
}

@Injectable()
export class HttpAuthApi extends AuthApi {
  private readonly http = inject(HttpClient);

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<ServerLogin>(`${environment.apiUrl}/auth/login`, request).pipe(
      map(({ accessToken, user }) => ({
        token: accessToken,
        role: user.role,
        fullName: user.fullNameAr,
      })),
    );
  }
}
