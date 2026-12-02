import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AuthService } from '@features/auth';

/** Placeholder until the real dashboard is built. The shell already provides menu and sign-out. */
@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>مرحباً، {{ auth.fullName() }}</h2>
    <p class="note">لوحة التحكم قيد البناء. الشاشة التالية في الخطة: قائمة المرضى.</p>
  `,
  styles: `
    .note {
      color: var(--muted);
    }
  `,
})
export class Dashboard {
  protected readonly auth = inject(AuthService);
}
