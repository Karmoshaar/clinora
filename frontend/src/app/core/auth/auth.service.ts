import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { AuthApi } from './auth-api';
import { LoginRequest, Role, Session } from './auth.models';
import { Capability, hasCapability } from './permissions';

const STORAGE_KEY = 'clinora.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(AuthApi);

  readonly session = signal<Session | null>(this.restore());
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly role = computed<Role | null>(() => this.session()?.role ?? null);
  readonly fullName = computed(() => this.session()?.fullName ?? '');

  can(capability: Capability): boolean {
    return hasCapability(this.role(), capability);
  }

  login(request: LoginRequest): Observable<Session> {
    return this.api.login(request).pipe(
      tap((session) => {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
        this.session.set(session);
      }),
    );
  }

  logout(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.session.set(null);
  }

  private restore(): Session | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  }
}
