import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { filter } from 'rxjs';

import { ResultHandler } from '@core/http';
import { UnsavedWorkService } from '@core/unsaved-work';
import { formatDate } from '@shared/format/date';
import { formatMoney } from '@shared/format/money';
import { InvoicesApi } from './invoices-api';
import { InvoiceDetails, PAYMENT_METHOD_LABELS, Payment } from './invoices.models';

export interface VoidPaymentDialogData {
  payment: Payment;
  invoiceCode: string;
}

function nonBlankValidator(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim().length > 0 ? null : { blank: true };
}

@Component({
  selector: 'app-void-payment-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './void-payment-dialog.html',
  styleUrls: ['./invoice-dialog.scss', './void-payment-dialog.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VoidPaymentDialog {
  private readonly api = inject(InvoicesApi);
  private readonly results = inject(ResultHandler);
  private readonly unsaved = inject(UnsavedWorkService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject(MatDialogRef<VoidPaymentDialog, InvoiceDetails | undefined>);
  readonly data = inject<VoidPaymentDialogData>(MAT_DIALOG_DATA);

  readonly money = formatMoney;
  readonly date = formatDate;
  readonly methodLabels = PAYMENT_METHOD_LABELS;
  readonly saving = signal(false);
  readonly submitError = signal('');

  readonly form = inject(NonNullableFormBuilder).group({
    reason: ['', [Validators.required, nonBlankValidator, Validators.maxLength(250)]],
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
  }

  requestClose(): void {
    if (this.saving()) return;
    this.unsaved.confirmIfDirty(this.form.dirty).subscribe((confirmed) => {
      if (confirmed) this.dialogRef.close();
    });
  }

  submit(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const reason = this.form.controls.reason.value.trim();
    this.saving.set(true);
    this.submitError.set('');

    this.api
      .voidPayment(this.data.payment.id, { reason })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.results.success('تم إلغاء الدفعة.');
          this.dialogRef.close(updated);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.submitError.set(this.results.message(err, 'تعذر إلغاء الدفعة. أعد المحاولة.'));
        },
      });
  }
}
