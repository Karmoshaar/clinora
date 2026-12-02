import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { ResultHandler } from '@core/http';
import { AuthService } from './auth.service';

/**
 * 401 -> back to login, 403 -> server/permission message, network/5xx -> generic message.
 * 400/404/409 are left to the screen that made the request, so it can show the server's reason.
 * The login call itself is handled by the login screen.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const results = inject(ResultHandler);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && !req.url.endsWith('/auth/login')) {
        if (error.status === 401) {
          auth.logout();
          results.success('انتهت الجلسة. سجّل الدخول من جديد.');
          void router.navigate(['/login']);
        } else if (error.status === 403) {
          results.error(error, 'هذا الإجراء ليس ضمن صلاحياتك.');
        } else if (error.status === 0 || error.status >= 500) {
          results.error(error);
        }
      }
      return throwError(() => error);
    }),
  );
};
