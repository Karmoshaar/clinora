import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';

import { AuthService, ROLE_LABELS } from '@features/auth';

/** Placeholder until the shell and the real dashboard are built (next tasks). */
@Component({
  selector: 'app-dashboard',
  imports: [MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="page">
      <h1>مرحباً، {{ auth.fullName() }}</h1>
      <p>الدور: {{ roleLabel() }}</p>
      <p class="note">هذه صفحة مؤقتة. الشاشة التالية في الخطة: الهيكل والقائمة الجانبية.</p>
      <button mat-stroked-button type="button" (click)="logout()">تسجيل الخروج</button>
    </main>
  `,
  styles: `
    .page {
      display: grid;
      gap: 12px;
      justify-items: start;
      padding: 48px 32px;
    }
    .note {
      color: var(--muted);
    }
  `,
})
export class Dashboard {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly roleLabel = computed(() => {
    const role = this.auth.role();
    return role ? ROLE_LABELS[role] : '';
  });

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
