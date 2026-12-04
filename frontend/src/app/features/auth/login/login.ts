import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router } from '@angular/router';

import { environment } from '../../../../environments/environment';
import { DEMO_ACCOUNTS, DemoAccount } from '@core/auth';
import { AuthService } from '@core/auth';
import { Logo } from '@shared/logo/logo';
import { PasswordField } from '@shared/ui/password-field/password-field';

/** What the user reads for each server answer. 401 and 403 differ on purpose. */
export function loginErrorMessage(status: number): string {
  switch (status) {
    case 401:
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    case 403:
      return 'هذا الحساب معطل. تواصل مع مدير النظام.';
    case 0:
      return 'تعذر الاتصال بالخادم. تحقق من الشبكة وأعد المحاولة.';
    default:
      return 'حدث خطأ غير متوقع. أعد المحاولة.';
  }
}

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    Logo,
    PasswordField,
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });
  readonly loading = signal(false);
  readonly error = signal('');
  readonly letters = 'CLINORA'.split('');

  /** Sample accounts are offered only while the mock is on. */
  readonly demoAccounts: DemoAccount[] =
    environment.useMock && !environment.linkAuthAndPatients ? DEMO_ACCOUNTS : [];

  fill(account: DemoAccount): void {
    this.form.setValue({ email: account.email, password: account.password });
    this.error.set('');
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl(this.returnUrl()),
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(loginErrorMessage(error.status));
      },
    });
  }

  /** Only same-site paths: "//evil.example" or full URLs are ignored. */
  private returnUrl(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    return url && url.startsWith('/') && !url.startsWith('//') ? url : '/dashboard';
  }
}
