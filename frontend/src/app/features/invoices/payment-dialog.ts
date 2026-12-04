import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { filter } from 'rxjs';

import { ResultHandler } from '@core/http';
import { UnsavedWorkService } from '@core/unsaved-work';
import { normalizeDigits } from '@shared/date/digits';
import { formatMoney } from '@shared/format/money';
import { InvoicesApi } from './invoices-api';
import {
  InvoiceDetails,
  InvoiceSummary,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
} from './invoices.models';

export interface PaymentDialogData {
  invoice: InvoiceSummary | InvoiceDetails;
}

function parseDecimal(raw: string): number | null {
  const clean = normalizeDigits(raw).replace(/,/g, '.').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(clean)) return null;
  const num = Number(clean);
  return Number.isFinite(num) ? num : null;
}

function amountValidator(maxRemaining: number): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const raw = control.value.trim();
    if (!raw) return { required: true };
    const value = parseDecimal(raw);
    if (value === null) return { format: true };
    if (value <= 0) return { minAmount: true };
    if (value > maxRemaining) return { maxAmount: true };
    return null;
  };
}

@Component({
  selector: 'app-payment-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './payment-dialog.html',
  styleUrls: ['./invoice-dialog.scss', './payment-dialog.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentDialog {
  private readonly api = inject(InvoicesApi);
  private readonly results = inject(ResultHandler);
  private readonly unsaved = inject(UnsavedWorkService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject(MatDialogRef<PaymentDialog, InvoiceDetails | undefined>);
  readonly data = inject<PaymentDialogData>(MAT_DIALOG_DATA);

  readonly money = formatMoney;
  readonly methods: PaymentMethod[] = ['Cash', 'Card', 'BankTransfer'];
  readonly methodLabels = PAYMENT_METHOD_LABELS;
  readonly selectedMethod = signal<PaymentMethod>('Cash');
  readonly saving = signal(false);
  readonly submitError = signal('');

  readonly form = inject(NonNullableFormBuilder).group({
    amount: ['', [amountValidator(this.data.invoice.remainingAmount)]],
  });

  constructor() {
    this.dialogRef.disableClose = true;
    this.dialogRef
      .backdropClick()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.requestClose());
    this.dialogRef
      .keydownEvents()
      .pipe(
        filter((e) => e.key === 'Escape'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.requestClose());

    this.form.controls.amount.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const normalized = normalizeDigits(value);
        if (normalized !== value) {
          this.form.controls.amount.setValue(normalized, { emitEvent: false });
        }
      });
  }

  fillFull(): void {
    this.form.controls.amount.setValue(String(this.data.invoice.remainingAmount));
    this.form.controls.amount.markAsDirty();
    this.form.controls.amount.markAsTouched();
  }

  selectMethod(method: PaymentMethod): void {
    this.selectedMethod.set(method);
  }

  isDirty(): boolean {
    return this.form.dirty || this.selectedMethod() !== 'Cash';
  }

  requestClose(): void {
    if (this.saving()) return;
    this.unsaved.confirmIfDirty(this.isDirty()).subscribe((confirmed) => {
      if (confirmed) this.dialogRef.close();
    });
  }

  submit(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const amount = parseDecimal(this.form.controls.amount.value);
    if (amount === null) return;

    this.saving.set(true);
    this.submitError.set('');

    this.api
      .pay(this.data.invoice.id, { amount, method: this.selectedMethod() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.results.success('تم تسجيل الدفعة.');
          this.dialogRef.close(updated);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.submitError.set(this.results.message(err, 'تعذر تسجيل الدفعة. أعد المحاولة.'));
        },
      });
  }
}
